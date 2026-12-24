import type { RealityId } from '../core';
import { Atelier } from './atelier';

const wood = '#633639',
  honey = '#ffbf42',
  light = '#fff2ae',
  cream = '#ffedc9';
export function cottage(id: RealityId, paint = '') {
  const m = new Atelier(),
    fairy = id === 'auralithe',
    prism = id === 'prism';
  const trim = prism ? '#41ffed' : fairy ? '#ffc657' : wood;
  const wall = prism ? '#7054bf' : fairy ? '#e6d9ff' : '#ffd89e';
  const roof = prism ? '#ff5472' : fairy ? '#118798' : paint || '#c04b32';
  m.box(wood, 0, 0.32, 0, 7.4, 0.64, 6.44);
  m.box(wall, 0, 1.86, 0, 7, 2.94, 6);
  for (const side of [-1, 1]) {
    for (const z of [-3, 3]) m.box(trim, side * 3.43, 1.83, z, 0.23, 3.1, 0.22);
    for (const z of [-1.65, 0, 1.65]) {
      m.box(wood, side * 3.52, 1.85, z, 0.15, 1.55, 1.12);
      m.box(light, side * 3.61, 1.85, z, 0.05, 1.28, 0.92);
      m.box(trim, side * 3.65, 1.85, z, 0.05, 0.1, 1);
    }
    const x = side * 2;
    m.box(wood, x, 1.86, -3.08, 1.52, 1.65, 0.22);
    m.box(light, x, 1.86, -3.21, 1.23, 1.38, 0.07);
    m.box(wood, x, 1.86, -3.27, 0.09, 1.48, 0.06);
    m.box(wood, x, 1.89, -3.27, 1.3, 0.09, 0.06);
    for (const s of [-1, 1])
      m.box('#367779', x + s * 0.94, 1.86, -3.12, 0.38, 1.6, 0.16);
    m.box('#ab5d37', x, 1, -3.32, 1.8, 0.35, 0.49);
    for (let i = -3; i <= 3; i++) {
      m.oval('#438453', x + i * 0.21, 1.24, -3.38, 0.4, 0.38, 0.35);
      m.oval(
        i % 2 ? '#ff5965' : honey,
        x + i * 0.22,
        1.42,
        -3.48,
        0.23,
        0.23,
        0.23,
      );
    }
  }
  m.box(trim, 0, 3.18, 0, 7.42, 0.26, 6.42);
  for (let i = 0; i < 3; i++)
    m.box(
      '#b08c73',
      0,
      0.075 + i * 0.15,
      -3.86 + i * 0.29,
      2.1,
      0.15 + i * 0.3,
      0.72,
    );
  for (const [width, z, color] of [
    [1.84, -3.1, trim],
    [1.48, -3.21, '#225863'],
  ] as const) {
    m.box(color, 0, 1.14, z, width, 1.65, 0.18);
    m.drum(color, 0, 1.95, z, width, 0.18, width, 0, Math.PI / 2);
  }
  m.drum(light, 0, 2, -3.32, 0.64, 0.06, 0.64, 0, Math.PI / 2);
  m.oval(honey, 0.49, 1.27, -3.37, 0.18, 0.18, 0.18);
  if (prism) {
    for (let i = 0; i < 6; i++) {
      const w = 8.8 - i * 0.83;
      m.oval(
        [roof, trim, '#472971'][i % 3],
        Math.sin(i * 1.5) * 0.68,
        3.56 + i * 0.55,
        0,
        w,
        0.74,
        w * 0.91,
      );
    }
    for (const s of [-1, 1]) {
      m.gem(trim, s * 3.45, 4.96, -2.9, 1.1, 2.8, 1.1);
      m.ring(honey, s * 3.45, 4.96, -2.9, 1.5, 1.5, 1.5, s * 0.33);
    }
    m.ring(trim, 0, 7.8, 0, 3, 3, 3, 0, Math.PI / 2);
    m.gem(honey, 0, 7.8, 0, 1.5, 2.4, 1.5);
  } else if (fairy) {
    for (const [x, z, y, r] of [
      [0, 0.7, 5.3, 2.45],
      [-2.77, -1.85, 4.2, 1.12],
      [2.77, -1.85, 4.2, 1.12],
    ]) {
      m.drum(wall, x, y - 0.95, z, r * 2, 2, r * 2);
      for (const dy of [0, 0.33])
        m.drum(trim, x, y + dy, z, r * 2.24, 0.15, r * 2.24);
      m.cone(roof, x, y + 1.37, z, r * 2.7, 2.34, r * 2.7);
      m.cone('#38bfbb', x, y + 2.4, z, r * 1.41, 2.3, r * 1.41);
      m.gem(honey, x, y + 3.65, z, 0.43, 0.76, 0.43);
      m.oval('#63478d', x, y - 0.48, z - r, 0.54, 0.96, 0.18);
      m.oval(light, x, y - 0.48, z - r - 0.08, 0.37, 0.76, 0.14);
    }
  } else {
    for (let i = 0; i < 13; i++)
      m.box(wall, 0, 3.29 + i * 0.2, 0, 7 - i * 0.54, 0.21, 6);
    for (const s of [-1, 1]) {
      m.box(wood, s * 2, 4.43, 0, 5.09, 0.36, 7.32, -s * 0.61);
      for (let i = 0; i < 8; i++) {
        const x = 0.24 + i * 0.51;
        m.box(
          i % 2 ? roof : paint || '#d95d39',
          s * x,
          6.13 - x * 0.7,
          0,
          0.79,
          0.24,
          7.55,
          -s * 0.56,
        );
      }
      m.box(cream, s * 2, 4.52, -3.81, 5.17, 0.21, 0.21, -s * 0.61);
    }
    m.drum(roof, 0, 6.16, 0, 0.46, 7.74, 0.46, 0, Math.PI / 2);
    m.drum(wood, 0, 4.36, -3.08, 1.43, 0.23, 1.43, 0, Math.PI / 2);
    m.drum(light, 0, 4.36, -3.22, 1.13, 0.1, 1.13, 0, Math.PI / 2);
    for (const a of [0, Math.PI / 2])
      m.box(wood, 0, 4.36, -3.31, 1.2, 0.11, 0.08, a);
    m.box('#934137', 2.2, 5.38, 1, 0.87, 2.76, 0.9);
    m.box(wood, 2.2, 6.78, 1, 1.13, 0.32, 1.16);
  }
  return m;
}
