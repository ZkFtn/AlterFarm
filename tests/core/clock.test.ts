import { describe, expect, it } from 'vitest';
import {
  FixedStepClock,
  MAX_FRAME_DELTA_SEC,
  SIMULATION_HZ,
} from '../../src/core/clock';

describe('FixedStepClock', () => {
  it('steps simulation deterministically at 10 Hz', () => {
    const clock = new FixedStepClock();
    const ticks: number[] = [];
    const executed = clock.advance(0.25, (tick) => ticks.push(tick));
    expect(executed).toBe(2);
    expect(ticks).toEqual([1, 2]);
    expect(SIMULATION_HZ).toBe(10);
  });

  it('caps large frame deltas to avoid jumps after tab sleep', () => {
    const clock = new FixedStepClock();
    const executed = clock.advance(10, () => {});
    expect(executed).toBe(Math.floor(MAX_FRAME_DELTA_SEC * SIMULATION_HZ));
  });

  it('does not advance while paused and resumes cleanly', () => {
    const clock = new FixedStepClock(5, true);
    expect(clock.advance(0.5, () => {})).toBe(0);
    expect(clock.currentTick).toBe(5);
    clock.setPaused(false);
    expect(clock.advance(0.1, () => {})).toBe(1);
    expect(clock.currentTick).toBe(6);
  });
});
