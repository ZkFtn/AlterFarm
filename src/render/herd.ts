import type { Scene, ShadowGenerator } from '@babylonjs/core';
import type { AnimalState } from '../core';
import { Atelier } from './atelier';
import { MAP_CATALOG } from '../data';

function model(cow: boolean) {
  const m = new Atelier(),
    ivory = '#fff2d9',
    ink = '#372f38',
    pink = '#ed927d',
    gold = '#ffad21';
  if (cow) {
    m.oval(ivory, 0, 0.96, 0, 1.25, 1.16, 1.93);
    for (const s of [-1, 1]) {
      for (const z of [-0.57, 0.57]) {
        m.drum(ivory, s * 0.37, 0.4, z, 0.25, 0.71, 0.25);
        m.drum(ink, s * 0.37, 0.11, z, 0.27, 0.22, 0.27);
      }
      m.oval(ink, s * 0.5, 1.1, 0.24, 0.31, 0.64, 0.75);
      m.oval(ink, s * 0.48, 1.53, -0.94, 0.52, 0.21, 0.23, s * 0.3);
      m.cone('#d5aa71', s * 0.31, 1.78, -0.92, 0.19, 0.44, 0.19, -s * 0.36);
    }
    m.oval(ink, -0.18, 1.4, -0.35, 0.67, 0.26, 0.66);
    m.oval(ivory, 0, 1.26, -0.96, 0.98, 0.96, 0.87);
    m.oval(pink, 0, 1.06, -1.32, 0.85, 0.48, 0.44);
    for (const s of [-1, 1]) {
      m.oval(ink, s * 0.24, 1.39, -1.32, 0.1, 0.14, 0.095);
      m.oval(ink, s * 0.18, 1.09, -1.53, 0.085, 0.07, 0.03);
    }
    m.drum('#bd4240', 0, 0.91, -0.91, 0.88, 0.14, 0.88);
    m.gem(gold, 0, 0.78, -1.28, 0.21, 0.25, 0.2);
  } else {
    m.oval(ivory, 0, 0.43, 0, 0.62, 0.57, 0.74);
    m.oval(ivory, 0, 0.72, -0.23, 0.46, 0.48, 0.46);
    m.gem(gold, 0, 0.68, -0.49, 0.23, 0.17, 0.24);
    for (const s of [-1, 1]) {
      m.drum(gold, s * 0.13, 0.13, 0, 0.06, 0.26, 0.06);
      m.oval(ink, s * 0.14, 0.77, -0.405, 0.06, 0.08, 0.06);
      m.oval('#e4ba81', s * 0.26, 0.45, 0.02, 0.19, 0.35, 0.46);
      m.oval('#e34437', 0, 0.95, -0.23 + s * 0.07, 0.12, 0.21, 0.14);
      m.petal('#95613d', s * 0.07, 0.61, 0.29, 0.19, 0.47, 0.25, s * 0.4);
    }
  }
  return m;
}
export function herd(scene: Scene, shadow: ShadowGenerator) {
  const fence = new Atelier();
  for (const {
    center: { x, z },
    width,
    depth,
  } of MAP_CATALOG.pens) {
    const back = x + width / 2 - 0.85;
    const trough = z + depth / 2 - 1.6;
    fence.box('#754634', back, 0.26, trough, 0.94, 0.48, 2.35);
    fence.box('#59c5df', back, 0.51, trough, 0.76, 0.05, 2.15);
    for (const side of [-1, 1]) {
      fence.box('#dc955d', back + side * 0.44, 0.51, trough, 0.12, 0.14, 2.4);
      fence.box('#dc955d', back, 0.51, trough + side * 1.14, 0.83, 0.14, 0.12);
    }
    for (const [dx, dy] of [
      [0, 0],
      [-1.06, 0],
      [-0.5, 0.73],
    ]) {
      const hay = z - depth / 2 + 1;
      fence.box('#e9af3e', back + dx, 0.37 + dy, hay, 1, 0.72, 1.5);
      for (const offset of [-0.43, 0.43])
        fence.box(
          '#ad6632',
          back + dx,
          0.37 + dy,
          hay + offset,
          1.03,
          0.75,
          0.09,
        );
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j <= 4; j++) {
        fence.box(
          '#995432',
          x + width * (j / 4 - 0.5),
          0.54,
          z + (s * depth) / 2,
          0.17,
          1.08,
          0.17,
        );
        if (j > 0 && j < 4)
          fence.box(
            '#995432',
            x + (s * width) / 2,
            0.54,
            z + depth * (j / 4 - 0.5),
            0.17,
            1.08,
            0.17,
          );
      }
      for (const y of [0.38, 0.83]) {
        fence.box('#dea36c', x, y, z + (s * depth) / 2, width, 0.12, 0.12);
        fence.box('#dea36c', x + (s * width) / 2, y, z, 0.12, 0.12, depth);
      }
    }
  }
  shadow.addShadowCaster(fence.bake(scene, 'pastures'));
  const seen = new Map<string, ReturnType<Atelier['bake']>>();
  return (animals: AnimalState[], time: number) => {
    for (const a of animals) {
      let mesh = seen.get(a.id);
      if (!mesh) {
        mesh = model(a.type === 'cow').bake(scene, a.id);
        shadow.addShadowCaster(mesh);
        seen.set(a.id, mesh);
      }
      mesh.position.set(a.position.x, 0, a.position.z);
      mesh.rotation.y = 1.08 + 0.43 * Math.sin(time * 0.54 + a.position.x);
      mesh.scaling.y = 1 + 0.018 * Math.sin(time * 3 + a.position.z);
    }
  };
}
