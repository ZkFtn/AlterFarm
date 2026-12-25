import { extent, type Fixture } from '../core/equipment';
import { occupied } from '../core/pasture';
import type { GameState } from '../core';
import type { Vec3, BuildingState } from '../core';
import { buildFarmAnchors } from './layout';

export const extraTrees = [
  [-19, 10, 7],
  [-6, 14, 6],
  [6, 10, 6],
  [-17, 1, 5],
  [-3, 21, 9],
  [9, 21, 8],
  [-13, 23, 10],
  [-17, 20, 7],
  [0, 17, 6],
  [-8, 25, 7],
  [21, 6, 7],
  [22, -14, 6],
];
export const rails = [
  [-21, -14, 7],
  [-10, -3, 8],
  [-16, -12, 0.2],
  [-10, -5, 0.2],
  [3, 10, 7],
  [6, 18, -1],
];
export function clearOfEquipment(x: number, z: number, fixtures: Fixture[]) {
  return !fixtures.some(({ x: px, z: pz, turn }, i) => {
    const [w, d] = extent(i, turn);
    return Math.abs(px - x) < w + 0.25 && Math.abs(pz - z) < d + 0.25;
  });
}
const anchors = buildFarmAnchors();
export function canWalk(x: number, z: number, buildings: BuildingState[]) {
  if (Math.max(Math.abs(x), Math.abs(z)) > 29.4) return false;
  if (extraTrees.some(([a, b]) => Math.hypot(a - x, b - z) < 0.8)) return false;
  if (
    rails.some(
      ([a, b, c]) => x > a - 0.44 && x < b + 0.44 && Math.abs(z - c) < 0.46,
    )
  )
    return false;
  return !anchors.some(({ id, position: base, rotationY, footprint }) => {
    const building = buildings.find((b) => b.id === id);
    const position = building?.position ?? base;
    const angle = rotationY + ((building?.turn ?? 0) * Math.PI) / 2;
    const dx = x - position.x,
      dz = z - position.z,
      c = Math.cos(angle),
      s = Math.sin(angle);
    return (
      Math.abs(dx * c - dz * s) < footprint.width / 2 + 0.32 &&
      Math.abs(dx * s + dz * c) < footprint.depth / 2 + 0.32
    );
  });
}
export function walk(p: Vec3, x: number, z: number, state: GameState) {
  const { buildings, animals, fences } = state;
  if (
    !occupied(animals, fences, p.x + x, p.z) &&
    clearOfEquipment(p.x + x, p.z, state.fixtures) &&
    canWalk(p.x + x, p.z, buildings)
  )
    p.x += x;
  if (
    !occupied(animals, fences, p.x, p.z + z) &&
    clearOfEquipment(p.x, p.z + z, state.fixtures) &&
    canWalk(p.x, p.z + z, buildings)
  )
    p.z += z;
}
