/**
 * Générateur pseudo-aléatoire déterministe (Mulberry32).
 * Aucun appel à Math.random() dans la simulation.
 */
export interface SeededRng {
  readonly seed: number;
  next(): number;
  range(min: number, max: number): number;
  int(min: number, maxInclusive: number): number;
  pick<T>(items: readonly T[]): T;
}

export function createSeededRng(initialSeed: number): SeededRng {
  let state = initialSeed >>> 0;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    get seed() {
      return initialSeed >>> 0;
    },
    next,
    range(min: number, max: number): number {
      return min + (max - min) * next();
    },
    int(min: number, maxInclusive: number): number {
      return Math.floor(min + (maxInclusive - min + 1) * next());
    },
    pick<T>(items: readonly T[]): T {
      if (items.length === 0) {
        throw new Error('Cannot pick from an empty array.');
      }
      return items[Math.floor(next() * items.length)] as T;
    },
  };
}
