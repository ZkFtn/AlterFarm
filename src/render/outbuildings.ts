import type { RealityId } from '../core';
import { Atelier } from './atelier';

const timber = '#683937',
  cream = '#ffecc1',
  gold = '#ffbb37',
  glass = '#ffec93';
function palette(id: RealityId, paint: string) {
  return id === 'normal'
    ? [paint || '#ba4131', '#344c54', cream, paint || '#ee6340']
    : id === 'auralithe'
      ? ['#665793', '#197d83', gold, '#75e3c3']
      : ['#712e87', '#372659', '#58f9e4', '#ff507b'];
}

export function barn(id: RealityId, paint = '') {
  const m = new Atelier(),
    [wall, roof, trim, accent] = palette(id, paint);
  const prism = id === 'prism',
    fae = id === 'auralithe';
  // Gambrel end, cut from upright boards following the two roof slopes.
  m.box(wall, 0, 1.78, 0, 7.8, 3.56, 6);
  for (let i = -10; i <= 10; i++) {
    const x = i * 0.38,
      h = 6.26 - 0.43 * Math.abs(x) - Math.max(0, Math.abs(x) - 2.76) * 1.06;
    for (const s of [-1, 1])
      m.box(i % 2 ? wall : accent, x, h / 2, s * 3, 0.374, h, 0.14);
  }
  for (const s of [-1, 1]) {
    for (const z of [-3, 3]) m.box(trim, s * 3.86, 1.85, z, 0.22, 3.7, 0.21);
    for (let i = -6; i <= 6; i++)
      m.box(wall, s * 3.91, 1.75, i * 0.44, 0.13, 3.5, 0.41);
    for (const z of [-1.65, 0, 1.65]) {
      m.box(trim, 3.99 * s, 2, z, 0.1, 1.38, 1.12);
      m.box(glass, 4.06 * s, 2, z, 0.06, 1.14, 0.91);
      m.box(timber, 4.1 * s, 2, z, 0.046, 0.09, 0.98);
    }
    for (const [x, y, w, a] of [
      [1.42, 5.72, 3.21, 0.403],
      [3.54, 4.03, 2.62, 0.985],
    ]) {
      m.box(roof, x * s, y, 0, w, 0.29, 6.95, -s * a);
      for (const z of [-3.49, 3.49])
        m.box(trim, x * s, y, z, w, 0.21, 0.15, -s * a);
      for (let i = -4; i <= 4; i++)
        m.box(roof, x * s, y + 0.16, i * 0.77, w, 0.07, 0.065, -s * a);
    }
    const x = s * 0.92;
    m.box(timber, x, 1.61, -3.12, 1.84, 3.22, 0.12);
    m.box(wall, x, 1.6, -3.21, 1.69, 3.02, 0.13);
    for (const a of [-0.51, 0.51])
      m.box(trim, x, 1.58, -3.31, 0.15, 3.31, 0.08, a);
    m.box(trim, s * 1.88, 1.66, -3.34, 0.18, 3.32, 0.17);
    m.box(timber, s * 0.19, 1.48, -3.39, 0.09, 0.45, 0.12);
    m.box(timber, s * 2.45, 2.65, -3.2, 0.44, 0.76, 0.35);
    m.box(glass, s * 2.45, 2.65, -3.33, 0.32, 0.56, 0.26);
    m.cone(roof, s * 2.45, 3.13, -3.24, 0.73, 0.38, 0.73);
  }
  m.box(trim, 0, 3.37, -3.23, 7.76, 0.21, 0.24);
  m.box(trim, 0, 4.61, -3.13, 1.83, 1.71, 0.18);
  m.box(timber, 0, 4.61, -3.25, 1.55, 1.43, 0.09);
  for (let i = -2; i <= 2; i++)
    m.box(accent, 0, 4.61 + i * 0.26, -3.34, 1.48, 0.15, 0.14);
  for (let i = 0; i < 3; i++) {
    const x = i === 2 ? -2.89 : -3.42 + i * 1.05,
      y = i === 2 ? 1.06 : 0.36;
    m.box('#ec9d31', x, y, -3.44, 0.98, 0.69, 0.67);
    for (const dx of [-0.28, 0.28])
      m.box('#af622c', x + dx, y, -3.44, 0.054, 0.71, 0.7);
  }
  if (prism) {
    for (let i = -2; i <= 2; i++) {
      m.gem(
        accent,
        i * 1.32,
        7 - 0.22 * Math.abs(i),
        0,
        1.1,
        2.2,
        1.1,
        i * 0.26,
      );
      m.ring(
        trim,
        i * 1.32,
        7 - 0.22 * Math.abs(i),
        0,
        1.38,
        1.38,
        1.38,
        i * 0.32,
      );
    }
  } else {
    for (const x of fae ? [-2.2, 0, 2.2] : [0]) {
      const y = 6.68 - Math.abs(x) * 0.4;
      m.drum(trim, x, y, 0, 1.44, 1.44, 1.44);
      m.drum(roof, x, y + 0.24, 0, 1.47, 0.54, 1.47);
      m.cone(
        fae ? accent : roof,
        x,
        y + (fae ? 1.85 : 1.08),
        0,
        2.23,
        fae ? 2.56 : 1.16,
        2.23,
      );
      m.gem(gold, x, y + (fae ? 3.2 : 1.81), 0, 0.4, 0.7, 0.4);
    }
  }
  return m;
}

// Counter faces north, towards the central lane.
export function market(id: RealityId, paint = '') {
  const m = new Atelier(),
    [, roof, trim, accent] = palette(id, paint);
  for (const x of [-2.72, 2.72]) {
    for (const z of [-1.46, 1.46]) {
      m.box(timber, x, 1.52, z, 0.23, 3.04, 0.23);
      m.box(trim, x, 0.34, z, 0.31, 0.53, 0.31);
      m.box(trim, x, 2.67, z, 0.32, 0.13, 0.32);
    }
    m.box(timber, x, 2.58, 0, 0.21, 0.18, 3.43);
    m.box(timber, x * 0.85, 2.59, 1.75, 0.05, 0.81, 0.05);
    m.drum(glass, x * 0.85, 2.1, 1.75, 0.39, 0.51, 0.39);
    m.cone(gold, x * 0.85, 2.43, 1.75, 0.59, 0.23, 0.59);
  }
  m.box(timber, 0, 1, -1.48, 5.38, 1.96, 0.13);
  for (const y of [0.87, 1.87]) m.box('#ab683f', 0, y, -1.2, 5.32, 0.15, 0.71);
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.54,
      c = i % 2 ? accent : trim;
    const y = id === 'prism' ? 3.24 + Math.cos(i * 1.3) * 0.33 : 3.24;
    m.box(c, x, y, 0, 0.55, 0.17, 4.17, 0, 0.17);
    m.oval(c, x, y - 0.41, 2.03, 0.56, 0.55, 0.19);
    m.box(i % 2 ? '#ca8246' : '#b16a39', x, 0.55, 1.32, 0.53, 1.1, 0.81);
    m.drum(i % 2 ? gold : accent, x, 1.28, -1.22, 0.3, 0.64, 0.3);
    m.drum(cream, x, 1.65, -1.22, 0.33, 0.1, 0.33);
  }
  m.box(timber, 0, 1.09, 1.32, 6.17, 0.17, 1.12);
  for (let i = -2; i <= 2; i++) {
    const x = i * 1.08;
    m.box('#86442e', x, 1.29, 1.37, 1.01, 0.3, 0.86);
    for (let j = 0; j < 8; j++) {
      const a = x + ((j % 4) - 1.5) * 0.224,
        b = 1.23 + Math.floor(j / 4) * 0.32;
      m.oval(
        ['#ed5035', '#99cc45', '#ffb12b', '#a2559e', '#fc7236'][i + 2],
        a,
        1.5,
        b,
        0.26,
        0.33,
        0.29,
      );
      m.oval('#468346', a + 0.04, 1.68, b, 0.15, 0.09, 0.09, 0.4);
    }
  }
  m.box(roof, 0, 3.16, 2.13, 2.54, 0.94, 0.14);
  for (const s of [-1, 1]) {
    m.oval(trim, s * 0.25, 3.22, 2.23, 0.65, 0.26, 0.11, s * 0.49);
    m.box(gold, s * 0.94, 3.16, 2.23, 0.19, 0.19, 0.1, 0.78);
  }
  m.box(trim, 0, 3.06, 2.24, 0.08, 0.46, 0.09);
  if (id === 'auralithe') {
    m.cone(roof, 0, 4.21, 0, 5.4, 2.08, 3.73);
    m.gem(trim, 0, 5.41, 0, 0.54, 0.93, 0.54);
  } else if (id === 'prism') {
    m.ring(trim, 0, 4.91, 0, 2.19, 2.19, 2.19, 0, Math.PI / 2);
    m.gem(accent, 0, 4.91, 0, 1.2, 1.75, 1.2);
  }
  return m;
}
