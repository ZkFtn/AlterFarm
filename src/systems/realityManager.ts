import { SIMULATION_HZ } from '../core/clock';
import type { EventBus } from '../core/events';
import type { GameState, RealityId } from '../core/types';
import type { RealityRegistry } from './realityRegistry';

export type RealityPhase = 'idle' | 'preloading' | 'fading' | 'returning' | 'error';

export interface RealityPreloadContext {
  signal: AbortSignal;
}

export type RealityPreloader = (
  targetId: RealityId,
  ctx: RealityPreloadContext,
) => Promise<void>;

export interface RealityManagerSnapshot {
  activeId: RealityId;
  pendingId: RealityId | null;
  phase: RealityPhase;
  fadeAlpha: number;
  lastError: string | null;
  switchCount: number;
  remainingTicks: number | null;
  cooldownTicks: number | null;
}

/**
 * Gestionnaire pur des transitions de réalité (phase P0/P3).
 * - Annule proprement toute requête concurrente via AbortController.
 * - Préserve intégralement l'état précédent en cas d'échec de préchargement.
 * - Ne modifie JAMAIS les pièces, la position, l'inventaire ni l'état des parcelles.
 */
export class RealityManager {
  private readonly registry: RealityRegistry;
  private readonly eventBus: EventBus;
  private readonly preloader: RealityPreloader;

  private activeRequestId = 0;
  private activeAbort: AbortController | null = null;
  private phase: RealityPhase = 'idle';
  private pendingId: RealityId | null = null;
  private fadeAlpha = 0;
  private lastError: string | null = null;
  private switchCount = 0;

  constructor(
    registry: RealityRegistry,
    eventBus: EventBus,
    preloader?: RealityPreloader,
  ) {
    this.registry = registry;
    this.eventBus = eventBus;
    this.preloader = preloader ?? (async () => {});
  }

  public getSnapshot(state: GameState): RealityManagerSnapshot {
    const remainingTicks =
      state.reality.endTick !== null
        ? Math.max(0, state.reality.endTick - state.clock.ticks)
        : null;
    const cooldownTicks =
      state.reality.cooldownUntilTick !== null
        ? Math.max(0, state.reality.cooldownUntilTick - state.clock.ticks)
        : null;

    return {
      activeId: state.reality.activeId,
      pendingId: this.pendingId,
      phase: this.phase,
      fadeAlpha: this.fadeAlpha,
      lastError: this.lastError,
      switchCount: this.switchCount,
      remainingTicks,
      cooldownTicks,
    };
  }

  public cancelPending(): void {
    if (this.activeAbort) {
      this.activeAbort.abort();
      this.activeAbort = null;
    }
    this.pendingId = null;
    this.fadeAlpha = 0;
    this.phase = 'idle';
  }

  public async requestSwitch(
    state: GameState,
    targetId: RealityId,
    options: { manualReturn?: boolean; ignoreCooldown?: boolean } = {},
  ): Promise<{ ok: boolean; reason?: string }> {
    if (!this.registry.has(targetId)) {
      return { ok: false, reason: `Unknown reality: ${targetId}` };
    }

    const from = state.reality.activeId;
    if (targetId === from && this.phase === 'idle') {
      return { ok: true };
    }

    if (
      !options.ignoreCooldown &&
      !options.manualReturn &&
      targetId !== this.registry.fallbackRealityId &&
      state.reality.cooldownUntilTick !== null &&
      state.clock.ticks < state.reality.cooldownUntilTick
    ) {
      return { ok: false, reason: 'Reality cooldown active' };
    }

    // Cancel any previous pending transition cleanly.
    if (this.activeAbort) {
      this.activeAbort.abort();
    }
    const controller = new AbortController();
    this.activeAbort = controller;
    const requestId = ++this.activeRequestId;

    this.pendingId = targetId;
    this.lastError = null;
    this.phase = options.manualReturn ? 'returning' : 'preloading';
    this.eventBus.emit({ type: 'RealityRequested', from, to: targetId, requestId });

    try {
      await this.preloader(targetId, { signal: controller.signal });

      // Check if superseded or aborted while preloading.
      if (controller.signal.aborted || requestId !== this.activeRequestId) {
        return { ok: false, reason: 'Transition cancelled' };
      }

      // Fade phase marker (instant settle when reducedMotion is enabled).
      this.phase = 'fading';
      this.fadeAlpha = state.settings.reducedMotion ? 0 : 1;

      // Atomic reality state update — strictly NO mutation to player economy, inventory, position, or plots.
      state.reality.activeId = targetId;
      if (targetId === this.registry.fallbackRealityId) {
        state.reality.endTick = null;
        state.reality.cooldownUntilTick =
          options.manualReturn || from !== this.registry.fallbackRealityId
            ? state.clock.ticks + this.registry.rules.cooldownDurationSec * SIMULATION_HZ
            : null;
      } else {
        state.reality.endTick =
          state.clock.ticks + this.registry.rules.activeDurationSec * SIMULATION_HZ;
        state.reality.cooldownUntilTick = null;
      }

      this.switchCount += 1;
      this.pendingId = null;
      this.activeAbort = null;
      this.phase = 'idle';
      this.fadeAlpha = 0;
      this.eventBus.emit({ type: 'RealityChanged', from, to: targetId, requestId });
      return { ok: true };
    } catch (err) {
      if (controller.signal.aborted || requestId !== this.activeRequestId) {
        return { ok: false, reason: 'Transition cancelled' };
      }
      const reason = err instanceof Error ? err.message : 'Asset preload failed';
      this.lastError = reason;
      this.pendingId = null;
      this.activeAbort = null;
      this.phase = 'error';
      this.fadeAlpha = 0;
      this.eventBus.emit({ type: 'RealityFailed', from, to: targetId, reason, requestId });
      return { ok: false, reason };
    }
  }

  /**
   * Vérifie l'expiration automatique du timer de réalité à chaque tick logique (10 Hz).
   */
  public tick(state: GameState): void {
    if (
      state.reality.activeId !== this.registry.fallbackRealityId &&
      state.reality.endTick !== null &&
      state.clock.ticks >= state.reality.endTick
    ) {
      const from = state.reality.activeId;
      state.reality.activeId = this.registry.fallbackRealityId;
      state.reality.endTick = null;
      state.reality.cooldownUntilTick =
        state.clock.ticks + this.registry.rules.cooldownDurationSec * SIMULATION_HZ;
      this.eventBus.emit({
        type: 'RealityChanged',
        from,
        to: this.registry.fallbackRealityId,
        requestId: ++this.activeRequestId,
      });
    }
  }
}
