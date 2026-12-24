import { describe, expect, it } from 'vitest';
import { EventBus } from '../../src/core/events';
import { createInitialGameState } from '../../src/core/state';
import { RealityManager } from '../../src/systems/realityManager';
import { RealityRegistry } from '../../src/systems/realityRegistry';

describe('RealityRegistry', () => {
  it('has complete FR/EN aliases and variant coverage for all 3 realities', () => {
    const registry = new RealityRegistry();
    const report = registry.validateCoverage();
    expect(report.valid).toBe(true);
    expect(report.missingAliases).toEqual([]);
    expect(report.missingVariants).toEqual([]);
  });

  it('resolves distinct localized names for crop.corn across realities', () => {
    const registry = new RealityRegistry();
    expect(registry.getDisplayName('crop.corn', 'normal', 'fr')).toBe('Maïs');
    expect(registry.getDisplayName('crop.corn', 'auralithe', 'fr')).toBe('Épi de mana');
    expect(registry.getDisplayName('crop.corn', 'prism', 'fr')).toBe('Spirale solaire');
    expect(registry.getDisplayName('building.home', 'auralithe', 'en')).toBe('Pocket castle');
  });
});

describe('RealityManager', () => {
  it('preserves economy, position, inventory, and plot IDs across 20 switches', async () => {
    const registry = new RealityRegistry();
    const bus = new EventBus();
    const manager = new RealityManager(registry, bus);
    const state = createInitialGameState();

    const beforeCoins = state.player.coins;
    const beforePos = { ...state.player.position };
    const beforeInventory = { ...state.player.inventory };
    const beforePlotIds = state.plots.map((p) => p.id);

    const sequence = ['auralithe', 'prism', 'normal'] as const;
    for (let i = 0; i < 20; i += 1) {
      const target = sequence[i % sequence.length]!;
      const result = await manager.requestSwitch(state, target, {
        manualReturn: target === 'normal',
        ignoreCooldown: true,
      });
      expect(result.ok).toBe(true);
    }

    expect(state.player.coins).toBe(beforeCoins);
    expect(state.player.position).toEqual(beforePos);
    expect(state.player.inventory).toEqual(beforeInventory);
    expect(state.plots.map((p) => p.id)).toEqual(beforePlotIds);
  });

  it('keeps previous reality unchanged if preloading fails', async () => {
    const registry = new RealityRegistry();
    const bus = new EventBus();
    const failedEvents: string[] = [];
    bus.on('RealityFailed', (e) => failedEvents.push(e.reason));

    const manager = new RealityManager(registry, bus, async () => {
      throw new Error('Missing GLB variant');
    });
    const state = createInitialGameState();

    const result = await manager.requestSwitch(state, 'auralithe');
    expect(result.ok).toBe(false);
    expect(state.reality.activeId).toBe('normal');
    expect(state.player.coins).toBe(80);
    expect(failedEvents).toEqual(['Missing GLB variant']);
  });
});
