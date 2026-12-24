import { it, expect } from 'vitest';
import { createInitialGameState, SIMULATION_HZ } from '../../src/core';
import { atDoor, blocked } from '../../src/world/placement';
import { nearby } from '../../src/systems/farm';
import { livestock, tickHerd } from '../../src/systems/herd';
import { canWalk } from '../../src/world/walk';
import { persist, recover } from '../../src/persistence/session';
import { STORAGE_KEYS } from '../../src/persistence/storage';

it('moves the shop, its counter and collision together', () => {
  const s = createInitialGameState(),
    market = s.buildings[2];
  const destination = { x: -16, y: 0, z: -8 };
  expect(blocked(s, market, s.buildings[1].position)).toBeTruthy();
  expect(blocked(s, market, destination)).toBe('');
  market.position = destination;
  expect(canWalk(-16, -8, s.buildings)).toBe(false);
  Object.assign(s.player.position, atDoor(s, 'market'));
  expect(nearby(s)).toBe('market');
});

it('restores the farm and paint from a backup without duplicating items', () => {
  const s = createInitialGameState(),
    b = s.buildings[0];
  b.position = { x: -18, y: 0, z: -8 };
  const map = new Map<string, string>();
  const adapter = {
    read: (k: string) => map.get(k) ?? null,
    write: (k: string, v: string) => map.set(k, v),
    remove: (k: string) => map.delete(k),
  };
  persist(adapter, s, { [b.id]: 2 });
  persist(adapter, s, {});
  map.set(STORAGE_KEYS.primary, '{');
  const result = recover(adapter);
  expect(result.colors[b.id]).toBe(2);
  expect(result.state.buildings).toEqual(s.buildings);
  expect(result.state.player.inventory).toEqual(s.player.inventory);
});

it.each([
  ['chicken', 90, 'product.egg', 5],
  ['cow', 150, 'product.milk', 8],
] as const)(
  'feeds, collects and sells %s once',
  (type, seconds, item, price) => {
    const s = createInitialGameState(),
      p = s.player;
    Object.assign(p.position, atDoor(s, 'barn'));
    expect(livestock(s, type, 'buy')).toBe(false);
    expect(livestock(s, type, 'feed')).toBe(true);
    expect(livestock(s, type, 'feed')).toBe(false);
    for (let i = 1; i < seconds * SIMULATION_HZ; i++) tickHerd(s);
    expect(livestock(s, type, 'collect')).toBe(false);
    tickHerd(s);
    expect(livestock(s, type, 'collect')).toBe(true);
    expect(livestock(s, type, 'collect')).toBe(false);
    expect(p.inventory[item]).toBe(1);
    Object.assign(p.position, atDoor(s, 'market'));
    const before = p.coins;
    expect(livestock(s, type, 'sell')).toBe(true);
    expect(livestock(s, type, 'sell')).toBe(false);
    expect(p.coins).toBe(before + price);
  },
);
it('respects pen capacity and available funds', () => {
  const s = createInitialGameState();
  Object.assign(s.player.position, atDoor(s, 'market'));
  s.player.coins = 34;
  expect(livestock(s, 'cow', 'buy')).toBe(false);
  s.player.coins = 100;
  expect(livestock(s, 'cow', 'buy')).toBe(true);
  expect(livestock(s, 'cow', 'buy')).toBe(true);
  expect(livestock(s, 'cow', 'buy')).toBe(false);
  expect(s.player.coins).toBe(30);
});
