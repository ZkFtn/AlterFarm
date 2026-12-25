import { cropModel, type FarmKit } from './kit';
import { TransformNode } from '@babylonjs/core';
import { Atelier } from './atelier';
import type { GameState, PlotState } from '../core';
import { center, nearby } from '../systems/farm';
import type { Mesh, Scene } from '@babylonjs/core';

export class Field {
  private key = '';
  private mesh?: Mesh;
  private crops = new Map<string, { name: string; node: TransformNode }>();
  constructor(
    private scene: Scene,
    private kit: FarmKit,
  ) {}
  sync(state: GameState) {
    const focus = nearby(state);
    const plots = state.plots.filter((p) => p.unlocked);
    const useKit = this.kit.ready && state.reality.activeId === 'normal';
    const key =
      String(useKit) +
      plots
        .map(
          (p) => p.stage + p.cropId + cropModel(p) + (p === focus ? '*' : ''),
        )
        .join('|');
    if (this.key === key) return;
    this.key = key;
    this.mesh?.dispose();
    const m = new Atelier();
    let visible = false;
    for (const plot of plots) {
      const { x, z } = center(plot);
      if (plot === focus) {
        visible = true;
        for (const s of [-1, 1]) {
          m.box('#ffe981', x + s * 1.11, 0.18, z, 0.06, 0.06, 2.26);
          m.box('#ffe981', x, 0.18, z + s * 1.11, 2.26, 0.06, 0.06);
        }
      }
      const name = useKit ? cropModel(plot) : '';
      const old = this.crops.get(plot.id);
      if (old?.name !== name) {
        old?.node.dispose();
        this.crops.delete(plot.id);
        if (name)
          this.crops.set(plot.id, {
            name,
            node: this.kit.put(name, x, z, 0.86, undefined, 0.2),
          });
      }
      if (plot.stage === 'empty') continue;
      visible = true;
      m.box(
        plot.watered ? '#4f332f' : '#b57345',
        x,
        0.155,
        z,
        2.12,
        0.095,
        2.12,
      );
      if (name) continue;
      for (const dx of [-0.51, 0.51])
        for (const dz of [-0.5, 0.5]) plant(m, plot, x + dx, z + dz);
    }
    this.mesh = visible ? m.bake(this.scene, 'field') : undefined;
  }
}
function plant(m: Atelier, p: PlotState, x: number, z: number) {
  if (p.stage === 'prepared') return;
  if (p.stage === 'seeded') {
    m.gem('#ffe19a', x, 0.23, z, 0.12, 0.1, 0.12);
    return;
  }
  const ripe = p.stage === 'mature',
    h = ripe ? (p.cropId === 'corn' ? 1.48 : 0.74) : 0.38;
  m.box('#427844', x, 0.2 + h / 2, z, 0.07, h, 0.07);
  for (const s of [-1, 1])
    m.petal(
      '#74ab39',
      x + 0.17 * s,
      0.19 + h * 0.72,
      z,
      0.53,
      0.22,
      0.24,
      0.67 * s,
    );
  if (!ripe) return;
  if (p.cropId === 'tomato')
    for (const s of [-1, 1])
      m.petal('#f54426', x + s * 0.14, 0.61, z - 0.11, 0.34, 0.34, 0.34);
  if (p.cropId === 'corn')
    m.petal('#ffbe23', x + 0.12, 1.36, z, 0.23, 0.63, 0.25, -0.32);
  if (p.cropId === 'carrot') m.petal('#fa7429', x, 0.35, z, 0.36, 0.48, 0.36);
}
