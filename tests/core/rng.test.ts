import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../../src/core/rng';

describe('createSeededRng', () => {
  it('produces identical deterministic sequences for the same seed', () => {
    const a = createSeededRng(20261224);
    const b = createSeededRng(20261224);
    const seqA = Array.from({ length: 10 }, () => a.next());
    const seqB = Array.from({ length: 10 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it('produces different sequences for different seeds', () => {
    const a = createSeededRng(100);
    const b = createSeededRng(101);
    expect(a.next()).not.toEqual(b.next());
  });

  it('respects integer bounds inclusively', () => {
    const rng = createSeededRng(42);
    for (let i = 0; i < 100; i += 1) {
      const value = rng.int(1, 3);
      expect(value).toBeGreaterThanOrEqual(1);
      expect(value).toBeLessThanOrEqual(3);
    }
  });
});
