export const SIMULATION_HZ = 10;
export const SIMULATION_STEP_SEC = 1 / SIMULATION_HZ;
export const MAX_FRAME_DELTA_SEC = 0.25;
export const DAY_DURATION_SEC = 12 * 60; // 12 minutes de jeu actif (Section 04)

export interface SimulationClockSnapshot {
  ticks: number;
  accumulatorSec: number;
  paused: boolean;
}

/**
 * Horloge de simulation à pas fixe (10 Hz) indépendante du framerate de rendu.
 * Plafonne le delta pour éviter les sauts après mise en veille ou changement d'onglet.
 */
export class FixedStepClock {
  private ticks: number;
  private accumulatorSec = 0;
  private paused: boolean;

  constructor(initialTicks = 0, paused = false) {
    this.ticks = initialTicks;
    this.paused = paused;
  }

  public get currentTick(): number {
    return this.ticks;
  }

  public get isPaused(): boolean {
    return this.paused;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.accumulatorSec = 0;
    }
  }

  public getSnapshot(): SimulationClockSnapshot {
    return {
      ticks: this.ticks,
      accumulatorSec: this.accumulatorSec,
      paused: this.paused,
    };
  }

  /**
   * Avance l'accumulateur et appelle `onTick` exactement N fois à 10 Hz.
   * Retourne le nombre de ticks exécutés.
   */
  public advance(rawDeltaSec: number, onTick: (tick: number, dtSec: number) => void): number {
    if (this.paused || rawDeltaSec <= 0 || !Number.isFinite(rawDeltaSec)) {
      return 0;
    }

    const clamped = Math.min(rawDeltaSec, MAX_FRAME_DELTA_SEC);
    this.accumulatorSec += clamped;

    let executed = 0;
    while (this.accumulatorSec + 1e-9 >= SIMULATION_STEP_SEC) {
      this.accumulatorSec -= SIMULATION_STEP_SEC;
      this.ticks += 1;
      executed += 1;
      onTick(this.ticks, SIMULATION_STEP_SEC);
    }
    return executed;
  }

  /**
   * Fraction [0, 1) utilisée pour interpoler le rendu entre deux ticks logiques.
   */
  public getInterpolationAlpha(): number {
    return Math.min(1, Math.max(0, this.accumulatorSec / SIMULATION_STEP_SEC));
  }
}
