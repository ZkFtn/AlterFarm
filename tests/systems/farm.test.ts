import { describe, expect, it } from 'vitest';
import { createInitialGameState, SIMULATION_HZ } from '../../src/core';
import {
  crop,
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
