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
// Surface occupied by each piece of equipment in the normal valley.
export const equipment = [
  ['puits', -5, 9.3, 0.88, 0.86, 0.86],
  ['silo', 18.8, 1, 0.78, 1.21, 1.21],
  ['remorque-rouge', 7, -3.6, 0.78, 0.8, 1.6],
  ['brouette', -12.4, -1, 0.88, 0.63, 0.71],
  ['botte-de-foin', 8, -1.6, 0.8, 0.35, 0.4],
  ['caisse-recolte', 3.4, -10.15, 0.95, 0.46, 0.35],
  ['arrosoir', -10.75, -0.08, 0.8, 0.4, 0.2],
] as const;
export function clearOfEquipment(x: number, z: number) {
  return !equipment.some(
    ([, px, pz, , w, d]) =>
      Math.abs(px - x) < w + 0.25 && Math.abs(pz - z) < d + 0.25,
  );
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
    const position = buildings.find((b) => b.id === id)?.position ?? base;
    const dx = x - position.x,
      dz = z - position.z,
      c = Math.cos(rotationY),
      s = Math.sin(rotationY);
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
    clearOfEquipment(p.x + x, p.z) &&
    canWalk(p.x + x, p.z, buildings)
  )
    p.x += x;
  if (
    !occupied(animals, fences, p.x, p.z + z) &&
    clearOfEquipment(p.x, p.z + z) &&
    canWalk(p.x, p.z + z, buildings)
  )
    p.z += z;
}
