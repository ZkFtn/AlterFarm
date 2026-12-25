import { extraTrees, rails } from '../world/walk';
import { createSeededRng, type RealityId } from '../core';
import { MAP_CATALOG } from '../data';
import { Atelier } from './atelier';

export function valley(id: RealityId, kit = false) {
  const m = new Atelier(),
    rng = createSeededRng(MAP_CATALOG.seed),
    r = rng.range;
  const normal = id === 'normal',
    fairy = id === 'auralithe';
  const greens = normal
    ? ['#427847', '#70a342', '#9abb47', '#275f47']
    : fairy
      ? ['#407597', '#56d3be', '#b28ce2', '#245478']
      : ['#75317f', '#ff6b82', '#27ccc1', '#413378'];
  const flowers = ['#fff8ca', '#ffb72b', '#ff735c', greens[2]];
  const wood = normal ? '#985632' : fairy ? '#916794' : '#673578';
  function tree(x: number, z: number, h: number) {
    m.drum(wood, x, h * 0.28, z, h * 0.12, h * 0.57, h * 0.12);
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4,
        size = h * (j === 6 ? 0.62 : 0.46);
      const X = x + Math.sin(a) * h * 0.22,
        Z = z + Math.cos(a) * h * 0.22,
        Y = h * (0.53 + j * 0.059);
      if (normal || fairy)
        m.oval(
          greens[Math.floor(j / 3)],
          X,
          Y,
          Z,
          size,
          size * (fairy ? 1.45 : 0.94),
          size,
        );
      else m.gem(greens[j % 3], X, Y, Z, size, size * 1.75, size, j * 0.4);
      if (fairy) m.oval('#ffec84', X, Y - size * 0.7, Z, 0.31, 0.54, 0.31);
    }
  }
  for (let i = 0; i < 61; i++) {
    const a = i * 2.4,
      dist = r(39, 60);
    m.oval(
      greens[i % 2],
      Math.cos(a) * dist,
      -2,
      Math.sin(a) * dist,
      r(16, 32),
      r(13, 32),
      23,
    );
  }
  for (let i = 0; i < 95; i++) {
    const a = i * 2.4,
      dist = r(33, 37);
    const x = Math.cos(a) * dist,
      z = Math.sin(a) * dist,
      h = r(5, 13);
    for (let j = 0; j < 3; j++)
      m.cone(
        greens[j === 0 ? 3 : 0],
        x,
        h * (0.29 + j * 0.21),
        z,
        h * (0.65 - j * 0.12),
        h * 0.63,
        h * (0.65 - j * 0.12),
      );
  }
  for (const t of MAP_CATALOG.trees)
    tree(t.position.x, t.position.z, t.scale * 6);
  for (const [x, z, h] of extraTrees) if (!kit || h > 6) tree(x, z, h);
  for (let i = 0; i < 135; i++) {
    const x = r(-34, 34),
      z = r(-34, 34);
    if (Math.abs(x) < 31 && Math.abs(z) < 31) continue;
    m.oval(rng.pick(greens), x, 0.48, z, 2.9, r(1.4, 3.3), 2.6);
  }
  if (!kit)
    for (const [start, end, z] of rails) {
      for (let x = start; x <= end; x += 2) {
        m.box(wood, x, 0.61, z, 0.23, 1.22, 0.25);
        m.box('#f3c585', x, 1.2, z, 0.28, 0.13, 0.29);
        if (x + 2 <= end)
          for (const y of [0.4, 0.91])
            m.box('#bc8050', x + 1, y, z, 2, 0.18, 0.14);
      }
    }
  for (let i = 0; i < 1550; i++) {
    const x = r(-22, 22),
      z = r(-14, 22);
    if (
      Math.abs(x) < 1.5 ||
      (x > 3.9 && x < 6.1 && z > -12.6 && z < 6) ||
      (x > 0 && x < 4 && z > -12.6 && z < -10.4) ||
      (z < -12 && Math.abs(x) < 3.5) ||
      (x > 9 && x < 19 && z > 5 && z < 15) ||
      Math.abs(z - 6) < 1.32 ||
      (x > -11.2 && x < 3.9 && z < -0.32) ||
      (Math.abs(x + 12) < 1.3 && z > 6)
    )
      continue;
    const h = r(0.14, 0.43);
    for (const s of [-1, 1])
      m.blade(
        rng.pick(greens),
        x + s * 0.06,
        h * 0.5,
        z,
        0.13,
        h,
        0.13,
        -s * 0.37,
      );
    if (i % 4 === 0) m.gem(rng.pick(flowers), x, h, z, 0.21, 0.16, 0.21);
  }
  for (let i = 0; i < 160; i++) {
    const x = r(-12, 13),
      z = r(4.82, 7.18);
    m.gem(
      i % 3 ? '#d6aa75' : '#a68157',
      x,
      0.057,
      z,
      r(0.1, 0.53),
      0.035,
      r(0.09, 0.27),
    );
  }
  for (let i = 0; i < 5; i++)
    m.oval('#e1bf94', -12 + i * 0.21, 0.061, 7.99 - i * 0.49, 1.34, 0.12, 0.62);
  const g = MAP_CATALOG.plotGrid;
  if (!kit)
    for (let i = 0; i < MAP_CATALOG.initialPlotCount; i++) {
      const x = g.origin.x + (i % g.columns) * g.spacingX,
        z = g.origin.z - Math.floor(i / g.columns) * g.spacingZ;
      for (let j = -2; j <= 2; j++)
        m.petal('#915939', x + j * 0.41, 0.09, z, 0.47, 0.21, 2.16);
    }
  // Sunflowers bordering the lane, outside the planting grid.
  for (let i = 0; i < 35; i++) {
    const x = i < 18 ? r(-16, -12) : r(-9.9, -5.4),
      z = r(0.42, 1.21),
      h = r(0.74, 1.49);
    m.drum(greens[0], x, h * 0.5, z, 0.068, h, 0.068);
    for (const s of [-1, 1])
      m.gem(greens[1], x + 0.15 * s, h * 0.55, z, 0.5, 0.16, 0.21, s * 0.61);
    for (let j = 0; j < 8; j++)
      m.gem(
        normal ? '#ffb514' : flowers[2],
        x + 0.21 * Math.cos(j * 0.785),
        h + 0.21 * Math.sin(j * 0.785),
        z,
        0.21,
        0.21,
        0.12,
      );
    m.oval(normal ? '#67342a' : '#fafca0', x, h, z - 0.06, 0.33, 0.33, 0.14);
  }
  return m;
}
