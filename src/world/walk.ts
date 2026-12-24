import type { Vec3 } from '../core';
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
  [8, -10, 6],
];
export const rails = [
  [-21, -14, 7],
  [-10, -3, 8],
  [-16, -12, 0.2],
  [-10, -5, 0.2],
  [3, 10, 7],
  [6, 18, -1],
];
const anchors = buildFarmAnchors();
function open(x: number, z: number) {
  if (Math.max(Math.abs(x), Math.abs(z)) > 29.4) return false;
  if (extraTrees.some(([a, b]) => Math.hypot(a - x, b - z) < 0.8)) return false;
  if (
    rails.some(
      ([a, b, c]) => x > a - 0.44 && x < b + 0.44 && Math.abs(z - c) < 0.46,
    )
  )
    return false;
  return !anchors.some(({ position, rotationY, footprint }) => {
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
export function walk(p: Vec3, x: number, z: number) {
  if (open(p.x + x, p.z)) p.x += x;
  if (open(p.x, p.z + z)) p.z += z;
}
