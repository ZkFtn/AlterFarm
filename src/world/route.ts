import type { GameState, Vec3 } from '../core';
import { occupied } from '../core/pasture';
import { canWalk, clearOfEquipment } from './walk';

export function passable(s: GameState, x: number, z: number) {
  return (
    canWalk(x, z, s.buildings) &&
    clearOfEquipment(x, z, s.fixtures) &&
    !occupied(s.animals, s.fences, x, z)
  );
}
// Search backwards from the destination. A closed pen is exhausted in a few
// steps without scanning the entire valley. Cache each half-metre cell once.
export function route(s: GameState, goal: Vec3): Vec3[] {
  const start = s.player.position;
  if (!Number.isFinite(goal.x) || !Number.isFinite(goal.z)) return [];
  if (!passable(s, goal.x, goal.z)) return [];
  const dx = goal.x - start.x,
    dz = goal.z - start.z;
  const samples = Math.ceil(Math.hypot(dx, dz) * 5);
  let direct = true;
  for (let i = 1; i < samples; i++)
    if (
      !passable(s, start.x + (dx * i) / samples, start.z + (dz * i) / samples)
    ) {
      direct = false;
      break;
    }
  if (direct) return [goal];
  const queue = [{ ...goal, parent: -1 }],
    seen = new Set<number>([0]);
  const cache = new Map<number, boolean>();
  const index = (x: number, z: number) =>
    Math.round((x - goal.x) * 2) * 256 + Math.round((z - goal.z) * 2);
  const clear = (x: number, z: number) => {
    const id = index(x, z);
    if (!cache.has(id)) cache.set(id, passable(s, x, z));
    return cache.get(id);
  };
  const steps = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i];
    if (
      Math.hypot(p.x - start.x, p.z - start.z) < 0.42 &&
      passable(s, (p.x + start.x) / 2, (p.z + start.z) / 2)
    ) {
      const path: Vec3[] = [];
      for (let j = i; j >= 0; j = queue[j].parent) {
        const { x, z } = queue[j];
        path.push({ x, y: 0, z });
      }
      return path;
    }
    for (const [u, v] of steps) {
      const x = p.x + u * 0.5,
        z = p.z + v * 0.5;
      const id = index(x, z);
      if (seen.has(id)) continue;
      if (!clear(x, z)) {
        seen.add(id);
        continue;
      }
      if (u && v && (!clear(p.x, z) || !clear(x, p.z))) continue;
      seen.add(id);
      queue.push({ x, y: 0, z, parent: i });
    }
  }
  return [];
}
