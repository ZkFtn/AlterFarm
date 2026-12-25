import { extent } from '../core/equipment';
import type { GameState, AnimalState, Vec3, Fence } from '../core';
import { species, trace, fenceDistance } from '../core/pasture';
import { MAP_CATALOG as map } from '../data';
import { extraTrees, rails } from './walk';
import { door, specs } from './placement';

export function clearSite(
  s: GameState,
  x: number,
  z: number,
  r: number,
  skip = -1,
) {
  if (Math.max(Math.abs(x), Math.abs(z)) + r > 28.5) return false;
  const touches = (a: number, b: number, w: number, d = w) =>
    Math.abs(a - x) < w + r && Math.abs(b - z) < d + r;
  if (
    touches(-3.65, -5.25, 7.6, 5.05) ||
    touches(8, -7.8, 0.45) ||
    touches(-9, 4, 0.5) ||
    touches(s.player.position.x, s.player.position.z, 0.48)
  )
    return false;
  if (
    extraTrees.some(([a, b]) => touches(a, b, 0.8)) ||
    map.trees.some((t) => touches(t.position.x, t.position.z, 1)) ||
    rails.some(([a, b, t]) =>
      touches((a + b) / 2, t, (b - a) / 2 + 0.16, 0.16),
    ) ||
    s.fixtures.some(
      (f, i) => i !== skip && touches(f.x, f.z, ...extent(i, f.turn)),
    )
  )
    return false;
  if (
    map.paths.some(({ from: a, to: b, width }) =>
      touches(
        (a.x + b.x) / 2,
        (a.z + b.z) / 2,
        Math.abs(a.x - b.x) / 2 + (a.x === b.x ? width / 2 : 0),
        Math.abs(a.z - b.z) / 2 + (a.z === b.z ? width / 2 : 0),
      ),
    )
  )
    return false;
  return !s.buildings.some((b) => {
    const { rotationY: t, footprint: f } = specs(b),
      p = door(b),
      c = Math.abs(Math.cos(t)),
      h = Math.abs(Math.sin(t));
    return (
      touches(p.x, p.z, 0.8) ||
      touches(
        b.position.x,
        b.position.z,
        (f.width * c + f.depth * h) / 2,
        (f.depth * c + f.width * h) / 2,
      )
    );
  });
}
export function canPlace(s: GameState, a: AnimalState, p: Vec3) {
  const r = species[a.type][3];
  return (
    Number.isInteger(p.x) &&
    Number.isInteger(p.z) &&
    p.y === 0 &&
    clearSite(s, p.x, p.z, r) &&
    !s.animals.some(
      (b) =>
        b.id !== a.id &&
        !b.stored &&
        Math.hypot(p.x - b.position.x, p.z - b.position.z) <
          r + species[b.type][3],
    ) &&
    !s.fences.some((e) => fenceDistance(e, p.x, p.z) < r + 0.08)
  );
}
export function drawFence(s: GameState, a: Vec3, b: Vec3): Fence[] | null {
  const key = (e: Fence) => [e.x, e.z, e.vertical].join(',');
  const existing = new Set(s.fences.map(key));
  const add = trace(a.x, a.z, b.x, b.z).filter((e) => !existing.has(key(e)));
  if (!add.length || s.fences.length + add.length > 512) return null;
  for (const edge of add) {
    for (const t of [0, 0.5, 1]) {
      if (
        !clearSite(
          s,
          edge.x + (edge.vertical ? 0 : t),
          edge.z + (edge.vertical ? t : 0),
          0.13,
        )
      )
        return null;
    }
    if (
      s.animals.some(
        (animal) =>
          !animal.stored &&
          fenceDistance(edge, animal.position.x, animal.position.z) <
            species[animal.type][3] + 0.08,
      )
    )
      return null;
  }
  return [...s.fences, ...add];
}
export function feedAt(s: GameState, id: string) {
  const a = s.animals.find((o) => o.id === id);
  if (
    !a ||
    a.stored ||
    !a.hunger ||
    a.readyToCollect ||
    !s.player.inventory['feed.ration']
  )
    return false;
  s.player.inventory['feed.ration']--;
  a.hunger = 0;
  return true;
}
export function collectAt(s: GameState, id: string) {
  const a = s.animals.find((o) => o.id === id);
  if (!a || a.stored || !a.readyToCollect) return false;
  if (a.type === 'cow' || a.type === 'chicken') {
    const key = a.type === 'cow' ? 'product.milk' : 'product.egg';
    s.player.inventory[key] = (s.player.inventory[key] ?? 0) + 1;
    a.hunger = 1;
  } else s.player.coins += 2;
  a.productionProgress = 0;
  a.readyToCollect = false;
  return true;
}
