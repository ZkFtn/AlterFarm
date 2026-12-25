import { describe, expect, it } from 'vitest';
import { createInitialGameState, SIMULATION_HZ } from '../../src/core';
import {
  crop,
  fieldStroke,
  center,
  nearby,
  stops,
  tend,
  tickFarm,
  trade,
} from '../../src/systems/farm';

describe('Farm actions', () => {
  it.each(['corn', 'carrot', 'tomato', 'wheat', 'pumpkin'] as const)(
    'keeps one %s harvest across realities',
    (id) => {
      const s = createInitialGameState(),
        c = crop(id),
        bag = s.player.inventory;
      const initial = bag[c.seedItemId];
      Object.assign(s.player.position, stops.field);
      expect(tend(s, id)).toBe(true);
      expect(tend(s, id)).toBe(true);
      expect(bag[c.seedItemId]).toBe(initial - 1);
      const plot = nearby(s);
      if (!plot || typeof plot === 'string') throw Error('No plot');
      tickFarm(s);
      expect(plot.progress).toBe(0);
      expect(tend(s, id)).toBe(true);
      s.clock.paused = true;
      tickFarm(s);
      expect(plot.progress).toBe(0);
      s.clock.paused = false;
      s.reality.activeId = 'auralithe';
      for (let i = 1; i < c.wateredDurationSec * SIMULATION_HZ; i++)
        tickFarm(s);
      expect(tend(s, id)).toBe(false);
      tickFarm(s);
      expect(tend(s, id)).toBe(true);
      expect(plot.cropId).toBeNull();
      expect(bag[c.harvestItemId]).toBe(c.yieldAmount);
      expect(trade(s, id, 'sell')).toBe(false);
      Object.assign(s.player.position, stops.market);
      s.reality.activeId = 'prism';
      expect(trade(s, id, 'sell', c.yieldAmount)).toBe(true);
      expect(trade(s, id, 'sell')).toBe(false);
      expect(s.player.coins).toBe(80 + c.yieldAmount * c.sellUnitPrice);
    },
  );
  it('rejects invalid purchases without changing stock or money', () => {
    const s = createInitialGameState();
    Object.assign(s.player.position, stops.barn);
    expect(nearby(s)).toBe('barn');
    expect(trade(s, 'corn', 'buy')).toBe(false);
    Object.assign(s.player.position, stops.market);
    const initial = structuredClone(s.player);
    for (const count of [-1, 0, 1.2, 17, NaN, Infinity])
      expect(trade(s, 'corn', 'buy', count)).toBe(false);
    expect(s.player).toEqual(initial);
    expect(trade(s, 'corn', 'buy', 16)).toBe(true);
    expect(s.player.coins).toBe(0);
    expect(s.player.inventory['seed.corn']).toBe(22);
  });
});

describe('2 × 2 field work', () => {
  it('walks the perimeter, skips locked or different stages, and clips at the edge', () => {
    const s = createInitialGameState();
    const first = s.plots.find((p) => p.cell.row === 0 && p.cell.col === 0)!;
    const group = fieldStroke(s, first, 'carrot');
    expect(group.map((p) => [p.cell.row, p.cell.col])).toEqual([
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 0],
    ]);
    group[1].unlocked = false;
    group[2].stage = 'prepared';
    expect(fieldStroke(s, first, 'carrot')).toEqual([first, group[3]]);
    const corner = s.plots.find((p) => p.cell.row === 3 && p.cell.col === 5)!;
    expect(fieldStroke(s, corner, 'carrot')).toEqual([corner]);
  });
  it('previews only available seeds and spends one per arrival', () => {
    const s = createInitialGameState(),
      first = s.plots[0],
      item = crop('carrot').seedItemId;
    for (const p of s.plots) p.stage = 'prepared';
    s.player.inventory[item] = 2;
    const jobs = fieldStroke(s, first, 'carrot');
    expect(jobs).toHaveLength(2);
    expect(s.player.inventory[item]).toBe(2);
    for (const p of jobs) {
      Object.assign(s.player.position, center(p));
      expect(tend(s, 'carrot')).toBe(true);
    }
    expect(s.player.inventory[item]).toBe(0);
    expect(
      fieldStroke(
        s,
        s.plots.find((p) => p.stage === 'prepared')!,
        'carrot',
      ),
    ).toEqual([]);
    expect(fieldStroke(s, first, 'carrot')).toEqual(jobs);
    first.stage = 'growing';
    expect(fieldStroke(s, first, 'carrot')).toEqual([]);
  });
});
