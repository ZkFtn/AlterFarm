import { extent } from '../core/equipment';
import { species, occupied } from '../core/pasture';
import type { BuildingState, GameState, Vec3 } from '../core';
import { MAP_CATALOG as map } from '../data';
import { extraTrees, rails, canWalk, clearOfEquipment } from './walk';

export const finishes = [
  '',
  '#247f79',
  '#4b6295',
  '#865095',
  '#d7912c',
  '#fff1cb',
];
export type Paint = Record<string, number>;
export function specs(b: BuildingState) {
  const base = map.buildings.find((def) => def.id === b.id)!;
  if (!b.turn) return base;
  const { x, z } = base.interactableOffset;
  const [dx, dz] = [
    [x, z],
    [z, -x],
    [-x, -z],
    [-z, x],
  ][b.turn];
  return {
    ...base,
    rotationY: base.rotationY + (b.turn * Math.PI) / 2,
    interactableOffset: { x: dx, y: 0, z: dz },
  };
}
export function door(b: BuildingState) {
  const { x, z } = b.position,
    offset = specs(b).interactableOffset;
  return { x: x + offset.x, z: z + offset.z };
}
export function atDoor(state: GameState, kind: 'market' | 'barn' | 'home') {
  return door(state.buildings.find((b) => b.logicalId === 'building.' + kind)!);
}
function bounds(b: BuildingState) {
  const { rotationY: a, footprint: f } = specs(b);
  const c = Math.abs(Math.cos(a)),
    s = Math.abs(Math.sin(a));
  return [(c * f.width + s * f.depth) / 2, (c * f.depth + s * f.width) / 2];
}
export function blocked(
  state: GameState,
  b: BuildingState,
  position: Vec3,
  restoring = false,
) {
  const { x, z } = position,
    [w, d] = bounds(b);
  const hits = (a: number, h: number, rx = 0, rz = rx) =>
    Math.abs(a - x) < w + rx && Math.abs(h - z) < d + rz;
  if (
    !Number.isInteger(x) ||
    !Number.isInteger(z) ||
    position.y !== 0 ||
    Math.abs(x) + w > 28 ||
    Math.abs(z) + d > 28
  )
    return 'Limite de la ferme';
  const p = state.player.position;
  const entry = door({ ...b, position });
  const original = specs(b).position;
  const home = x === original.x && z === original.z;
  const proposed = state.buildings.map((o) =>
    o.id === b.id ? { ...b, position } : o,
  );
  if (!canWalk(p.x, p.z, proposed) || (!home && hits(-9, 4, 0.5)))
    return 'Passage du personnage';
  for (const other of proposed) {
    if (other.id !== b.id) {
      const [a, h] = bounds(other);
      if (hits(other.position.x, other.position.z, a + 0.7, h + 0.7))
        return 'Autre bâtiment';
    }
    const entry = door(other);
    if (!canWalk(entry.x, entry.z, proposed)) return 'Entrée bloquée';
  }
  if (
    !restoring &&
    (state.animals.some(
      (a) => !a.stored && hits(a.position.x, a.position.z, species[a.type][3]),
    ) ||
      state.fences.some((e) =>
        hits(
          e.x + (e.vertical ? 0 : 0.5),
          e.z + (e.vertical ? 0.5 : 0),
          e.vertical ? 0.16 : 0.6,
          e.vertical ? 0.6 : 0.16,
        ),
      ) ||
      occupied(state.animals, state.fences, entry.x, entry.z))
  )
    return 'Élevage';
  if (
    home &&
    (restoring ||
      ((!b.turn || clearOfEquipment(entry.x, entry.z, state.fixtures)) &&
        !state.fixtures.some((f, i) => hits(f.x, f.z, ...extent(i, f.turn)))))
  )
    return '';
  if (
    !restoring &&
    (state.fixtures.some((f, i) => hits(f.x, f.z, ...extent(i, f.turn))) ||
      !clearOfEquipment(entry.x, entry.z, state.fixtures))
  )
    return 'Équipement';
  if (hits(-3.65, -5.25, 7.6, 5.05)) return 'Champs';
  if (rails.some(([a, h, t]) => hits((a + h) / 2, t, (h - a) / 2 + 0.25, 0.25)))
    return 'Clôture';
  if (
    extraTrees.some(([a, h]) => hits(a, h, 1)) ||
    map.trees.some((t) => hits(t.position.x, t.position.z, 1.2))
  )
    return 'Arbre';
  if (
    map.paths.some(({ from: a, to: c, width }) =>
      hits(
        (a.x + c.x) / 2,
        (a.z + c.z) / 2,
        Math.abs(a.x - c.x) / 2 + (a.x === c.x ? width / 2 : 0),
        Math.abs(a.z - c.z) / 2 + (a.z === c.z ? width / 2 : 0),
      ),
    )
  )
    return 'Chemin';
  return '';
}
