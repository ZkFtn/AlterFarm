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

export interface Fixture {
  x: number;
  z: number;
  turn: number;
}
export const labels = [
  'Puits',
  'Silo',
  'Remorque',
  'Brouette',
  'Foin',
  'Caisse',
  'Arrosoir',
];
export function initialFixtures(): Fixture[] {
  return equipment.map(([, x, z]) => ({ x, z, turn: 0 }));
}
export function extent(i: number, turn: number): [number, number] {
  const [, , , , w, d] = equipment[i];
  return turn % 2 ? [d, w] : [w, d];
}
