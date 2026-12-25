import type { Scene, ShadowGenerator } from '@babylonjs/core';
import type { AnimalState } from '../core';
import { Atelier } from './atelier';
import { TransformNode, type AnimationGroup, type Mesh } from '@babylonjs/core';
import type { GameState } from '../core';
import { species } from '../core/pasture';
import type { AssetManager } from './assetManager';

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
export function herd(
  scene: Scene,
  shadow: ShadowGenerator,
  assets: AssetManager,
) {
  let previous: GameState['fences'] | undefined, fence: Mesh | undefined;
  const seen = new Map<
    string,
    { root: TransformNode; clips: AnimationGroup[]; active?: AnimationGroup }
  >();
  function spawn(a: AnimalState) {
    const root = new TransformNode(a.id, scene);
    const entry = {
      root,
      clips: [] as AnimationGroup[],
      active: undefined as AnimationGroup | undefined,
    };
    seen.set(a.id, entry);
    const [, name, scale] = species[a.type];
    if (!name || (a.type === 'cow' && a.id !== 'animal.cow.01')) {
      const m = model(a.type === 'cow').bake(scene, a.id);
      m.parent = root;
      m.rotation.y = Math.PI;
      shadow.addShadowCaster(m);
    } else {
      root.scaling.setAll(scale);
      void assets
        .acquire('ferme.' + name, '/assets/ferme/' + name + '.glb', 'pasture')
        .then((container) => {
          if (scene.isDisposed) return;
          for (const material of container.materials)
            material.fogEnabled = false;
          container.addAllToScene();
          for (const node of container.rootNodes) node.parent = root;
          for (const m of container.meshes) {
            m.receiveShadows = true;
            shadow.addShadowCaster(m, false);
          }
          for (const clip of container.animationGroups) clip.stop();
          entry.clips = container.animationGroups;
        })
        .catch((e) => {
          if (!scene.isDisposed) console.warn('Animal indisponible', name, e);
        });
    }
    return entry;
  }
  return (state: GameState, time: number, paused: boolean) => {
    if (previous !== state.fences) {
      previous = state.fences;
      if (fence) {
        shadow.removeShadowCaster(fence);
        fence.dispose();
        fence = undefined;
      }
      const posts = new Set<string>(),
        m = new Atelier();
      for (const { x, z, vertical: v } of state.fences) {
        const dx = v ? 0 : 1,
          dz = v ? 1 : 0;
        for (const i of [0, 1]) {
          const px = x + dx * i,
            pz = z + dz * i,
            key = px + ',' + pz;
          if (posts.has(key)) continue;
          posts.add(key);
          m.box('#884729', px, 0.52, pz, 0.145, 1.04, 0.145);
          m.box('#f0bd77', px, 1.05, pz, 0.176, 0.1, 0.176);
        }
        for (const y of [0.38, 0.79])
          m.box(
            '#d58a50',
            x + dx * 0.5,
            y,
            z + dz * 0.5,
            v ? 0.11 : 1,
            0.14,
            v ? 1 : 0.11,
          );
      }
      if (posts.size) {
        fence = m.bake(scene, 'clotures');
        shadow.addShadowCaster(fence);
      }
    }
    for (const a of state.animals) {
      if (a.stored && !seen.has(a.id)) continue;
      const f = seen.get(a.id) ?? spawn(a);
      f.root.setEnabled(!a.stored);
      f.root.position.set(a.position.x, 0, a.position.z);
      f.root.rotation.y = -1.13 + ((a.turn ?? 0) * Math.PI) / 2;
      if (paused || a.stored) {
        f.active?.pause();
        continue;
      }
      const clip = f.clips.find((c) =>
        c.name.endsWith((time + a.position.x) % 15 > 10 ? '|Eating' : '|Idle'),
      );
      if (clip !== f.active) {
        f.active?.stop();
        f.active = clip;
      }
      if (clip && !clip.isPlaying) clip.play(true);
    }
  };
}
