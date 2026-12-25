import { atDoor } from '../../src/world/placement';
import { it, expect } from 'vitest';
import { createInitialGameState } from '../../src/core';
import { clearOfEquipment } from '../../src/world/walk';
import { passable, route } from '../../src/world/route';
import { propose } from '../../src/world/relocate';
import { parseAndValidateSaveJson } from '../../src/persistence';
const point = (x: number, z: number) => ({ x, y: 0, z });
it('moves a fixture and its obstacle only in the preview', () => {
  const s = createInitialGameState();
  const { next, reason } = propose(
    s,
    { kind: 'fixture', index: 0 },
    point(-16, -7),
    1,
  );
  expect(reason).toBe('');
  expect(clearOfEquipment(-16, -7, s.fixtures)).toBe(true);
  expect(clearOfEquipment(-16, -7, next.fixtures)).toBe(false);
  expect(next.fixtures[0].turn).toBe(1);
  expect(
    parseAndValidateSaveJson(JSON.stringify(next)).value!.fixtures,
  ).toEqual(next.fixtures);
  expect(
    propose(s, { kind: 'fixture', index: 0 }, point(-4, -4)).reason,
  ).toBeTruthy();
  expect(
    propose(s, { kind: 'fixture', index: 0 }, point(15, -12)).reason,
  ).toBeTruthy();
});
it('migrates v3 without moving animals or changing funds', () => {
  const s = createInitialGameState();
  const v3 = { ...s, schemaVersion: 3, fixtures: undefined };
  expect(parseAndValidateSaveJson(JSON.stringify(v3)).value).toEqual(s);
});
it('routes past a fence and never enters a closed pen', () => {
  const s = createInitialGameState();
  const target = point(-8, -2);
  const path = route(s, target);
  expect(path.at(-1)).toEqual(target);
  expect(path.every((p) => passable(s, p.x, p.z))).toBe(true);
  expect(path.some((p) => p.x < -10.4 || p.x > -4.6)).toBe(true);
  expect(route(s, point(13, -4))).toEqual([]);
  expect(route(s, point(14, 10))).toEqual([]);
});

it('rotates the market, its entrance and collision together', () => {
  const s = createInitialGameState();
  const { next, reason } = propose(
    s,
    { kind: 'building', index: 2 },
    s.buildings[2].position,
    1,
  );
  expect(reason).toBe('');
  expect(s.buildings[2].turn).toBe(0);
  expect(next.buildings[2].turn).toBe(1);
  expect(atDoor(next, 'market')).toEqual({ x: 3, z: -16 });
  expect(passable(next, 3, -16)).toBe(true);
  expect(passable(next, 0, -13)).toBe(false);
  expect(
    parseAndValidateSaveJson(JSON.stringify(next)).value!.buildings,
  ).toEqual(next.buildings);
});
