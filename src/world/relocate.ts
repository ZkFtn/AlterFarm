import type { GameState, Vec3 } from '../core';
import { extent, labels } from '../core/equipment';
import { species, fenceDistance } from '../core/pasture';
import { canPlace, clearSite } from './paddock';
import { blocked, specs } from './placement';
export type Selection = {
  kind: 'animal' | 'fixture' | 'building';
  index: number;
};
export function describe(s: GameState, { kind, index: i }: Selection) {
  if (kind === 'building') {
    const b = s.buildings[i],
      f = specs(b).footprint;
    return {
      label: ['Maison', 'Grange', 'Marché'][i],
      p: b.position,
      w: f.width / 2,
      d: f.depth / 2,
      angle: specs(b).rotationY,
    };
  }
  if (kind === 'animal') {
    const a = s.animals[i],
      [label, , , r] = species[a.type];
    return { label, p: a.position, w: r, d: r, angle: 0 };
  }
  const f = s.fixtures[i],
    [w, d] = extent(i, f.turn);
  return { label: labels[i], p: { x: f.x, y: 0, z: f.z }, w, d, angle: 0 };
}
// Only change the preview. Accepted transforms are committed together by the editor.
export function propose(s: GameState, selection: Selection, p: Vec3, turn = 0) {
  const { kind, index: i } = selection;
  let reason = '';
  const next = { ...s };
  if (kind === 'building') {
    const b = { ...s.buildings[i], turn: (s.buildings[i].turn + turn) % 4 };
    reason = blocked(s, b, p);
    next.buildings = s.buildings.map((o, j) =>
      i === j ? { ...b, position: p } : o,
    );
  } else if (kind === 'animal') {
    const a = s.animals[i];
    if (a.stored || !canPlace(s, a, p)) reason = 'Espace insuffisant';
    next.animals = s.animals.map((o, j) =>
      i === j ? { ...o, position: p, turn: ((o.turn ?? 0) + turn) % 4 } : o,
    );
  } else {
    const f = s.fixtures[i],
      t = (f.turn + turn) % 4;
    const [w, d] = extent(i, t);
    const r = Math.max(w, d);
    if (
      !Number.isFinite(p.x) ||
      !Number.isFinite(p.z) ||
      !clearSite(s, p.x, p.z, r, i) ||
      s.fences.some((e) => fenceDistance(e, p.x, p.z) < r + 0.16) ||
      s.animals.some(
        (a) =>
          !a.stored &&
          Math.hypot(p.x - a.position.x, p.z - a.position.z) <
            r + species[a.type][3],
      )
    )
      reason = 'Emplacement occupé';
    next.fixtures = s.fixtures.map((o, j) =>
      i === j ? { x: p.x, z: p.z, turn: t } : o,
    );
  }
  return { next, reason };
}
