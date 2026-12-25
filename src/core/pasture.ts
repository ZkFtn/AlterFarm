import type { AnimalState, Fence } from './types';

export const species = {
  chicken: ['Poule', '', 1, 0.43],
  cow: ['Vache', 'Cow', 0.39, 1.1],
  Horse: ['Cheval bai', 'Horse', 0.47, 1.4],
  Horse_White: ['Cheval blanc', 'Horse_White', 0.47, 1.4],
  Donkey: ['Âne', 'Donkey', 0.44, 1.1],
  Alpaca: ['Alpaga', 'Alpaca', 0.34, 0.9],
  Husky: ['Husky', 'Husky', 0.32, 0.8],
  ShibaInu: ['Shiba inu', 'ShibaInu', 0.27, 0.65],
  Bull: ['Taureau', 'Bull', 0.44, 1.25],
  Fox: ['Renard', 'Fox', 0.28, 0.72],
  Deer: ['Biche', 'Deer', 0.38, 1],
  Stag: ['Cerf', 'Stag', 0.48, 1.2],
  Wolf: ['Loup', 'Wolf', 0.42, 1],
} as const;

export function reserves(): AnimalState[] {
  return (Object.keys(species) as (keyof typeof species)[])
    .filter((type) => type !== 'cow' && type !== 'chicken')
    .map((type) => ({
      id: 'animal.' + type + '.01',
      type,
      position: { x: 0, y: 0, z: 0 },
      stored: true,
      hunger: 0,
      productionProgress: 0,
      readyToCollect: false,
    }));
}
// A fence is a unit edge starting at its lower coordinate.
export function trace(x: number, z: number, u: number, v: number): Fence[] {
  if (![x, z, u, v].every((n) => Number.isInteger(n) && Math.abs(n) <= 28))
    return [];
  const edges: Fence[] = [];
  for (let i = Math.min(x, u); i < Math.max(x, u); i++)
    for (const row of new Set([z, v]))
      edges.push({ x: i, z: row, vertical: false });
  for (let i = Math.min(z, v); i < Math.max(z, v); i++)
    for (const col of new Set([x, u]))
      edges.push({ x: col, z: i, vertical: true });
  return edges;
}
export function starterFences() {
  return [...trace(9, -7, 17, -2), ...trace(10, -16, 20, -9)];
}
export function fenceDistance(e: Fence, x: number, z: number) {
  const dx = x - e.x,
    dz = z - e.z;
  return Math.hypot(
    Math.max(0, Math.abs(dx - (e.vertical ? 0 : 0.5)) - (e.vertical ? 0 : 0.5)),
    Math.max(0, Math.abs(dz - (e.vertical ? 0.5 : 0)) - (e.vertical ? 0.5 : 0)),
  );
}
export function occupied(
  herd: AnimalState[],
  edges: Fence[],
  x: number,
  z: number,
) {
  return (
    herd.some(
      (a) =>
        !a.stored &&
        Math.hypot(a.position.x - x, a.position.z - z) <
          species[a.type][3] + 0.16,
    ) || edges.some((e) => fenceDistance(e, x, z) < 0.37)
  );
}
