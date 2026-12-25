import { it, expect } from 'vitest';
import { createInitialGameState, SIMULATION_HZ } from '../../src/core';
import { trace, occupied } from '../../src/core/pasture';
import { canPlace, drawFence, collectAt } from '../../src/world/paddock';
import { parseAndValidateSaveJson } from '../../src/persistence';
import { tickHerd, livestock } from '../../src/systems/herd';
import { atDoor, blocked } from '../../src/world/placement';
const point = (x: number, z: number) => ({ x, y: 0, z });
it('places horses independently from the farmer and collects once', () => {
  const s = createInitialGameState(),
    a = s.animals.find((a) => a.type === 'Horse')!;
  const p = point(21, -5);
  expect(canPlace(s, a, p)).toBe(true);
  expect(canPlace(s, a, point(15, -12))).toBe(false);
  expect(canPlace(s, a, point(-7, -4))).toBe(false);
  Object.assign(a, { position: p, stored: false });
  s.player.position = point(-8, 4);
  const initial = s.player.coins;
  for (let i = 0; i < 120 * SIMULATION_HZ; i++) tickHerd(s);
  expect(a.position).toEqual(point(21, -5));
  expect(collectAt(s, a.id)).toBe(true);
  expect(collectAt(s, a.id)).toBe(false);
  expect(s.player.coins).toBe(initial + 2);
  expect(blocked(s, s.buildings[2], p)).toBeTruthy();
});
it('builds aligned pens and rejects fences through animals', () => {
  const s = createInitialGameState(),
    a = s.animals.find((a) => a.type === 'Horse')!;
  Object.assign(a, { position: point(21, -5), stored: false });
  expect(drawFence(s, point(19, -5), point(24, -5))).toBeNull();
  const start = point(19, -3),
    end = point(24, -7);
  const edges = drawFence(s, start, end)!;
  expect(edges.length).toBe(s.fences.length + 18);
  s.fences = edges;
  expect(drawFence(s, end, start)).toBeNull();
  expect(occupied([], edges, 19, -5.2)).toBe(true);
  expect(occupied([], edges, 20, -5)).toBe(false);
  expect(trace(2, 2, 2, 5)).toHaveLength(3);
  expect(parseAndValidateSaveJson(JSON.stringify(s)).value?.fences).toEqual(
    edges,
  );
});
it('keeps bought animals in reserve until placed', () => {
  const s = createInitialGameState();
  Object.assign(s.player.position, atDoor(s, 'market'));
  expect(livestock(s, 'cow', 'buy')).toBe(true);
  expect(s.animals.at(-1)?.stored).toBe(true);
});
it('upgrades v2 enclosures and preserves existing production', () => {
  const s = createInitialGameState();
  const animals = s.animals.slice(0, 2);
  animals[0].productionProgress = 0.5;
  const result = parseAndValidateSaveJson(
    JSON.stringify({ ...s, schemaVersion: 2, fences: undefined, animals }),
  ).value!;
  expect(result.animals.slice(0, 2)).toEqual(animals);
  expect(result.animals.filter((a) => a.stored)).toHaveLength(11);
  expect(result.fences.length).toBeGreaterThan(0);
});
it('stores the same animal with its progress and restores it intact', () => {
  const s = createInitialGameState(),
    a = s.animals[0];
  a.hunger = 0;
  a.productionProgress = 0.5;
  a.stored = true;
  tickHerd(s);
  expect(a.productionProgress).toBe(0.5);
  const copy = parseAndValidateSaveJson(JSON.stringify(s)).value!;
  expect(copy.animals[0]).toEqual(a);
});
