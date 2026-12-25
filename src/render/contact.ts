import {
  Color3,
  DynamicTexture,
  Matrix,
  MeshBuilder,
  StandardMaterial,
  type Scene,
} from '@babylonjs/core';
import type { GameState } from '../core';
import { species } from '../core/pasture';
import { extent } from '../core/equipment';
import { extraTrees } from '../world/walk';
import { MAP_CATALOG } from '../data';

// One shared soft contact pass, also visible without the real-time shadow map.
export function contacts(scene: Scene) {
  const tex = new DynamicTexture('contact', 128, scene, false);
  const ctx = tex.getContext(),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.52)');
  g.addColorStop(0.52, 'rgba(255,255,255,0.32)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  tex.hasAlpha = true;
  tex.update();
  const mat = new StandardMaterial('occlusion', scene);
  mat.disableLighting = true;
  mat.emissiveColor = Color3.FromHexString('#263c21');
  mat.opacityTexture = tex;
  const ground = MeshBuilder.CreateGround(
    'contacts',
    { width: 2, height: 2 },
    scene,
  );
  ground.material = mat;
  ground.isPickable = false;
  ground.alwaysSelectAsActiveMesh = true;
  const matrix = Matrix.Identity();
  let data = new Float32Array(0),
    previous: GameState | undefined,
    ready = '';
  return (s: GameState) => {
    const ids = s.animals.map((a) => (a.stored ? '' : a.id)).join();
    if (s !== previous || ready !== ids) {
      ready = ids;
      previous = s;
      const values: number[] = [];
      function add(x: number, z: number, w: number, d: number) {
        Matrix.ScalingToRef(w, 1, d, matrix);
        matrix.setTranslationFromFloats(x, 0.019, z);
        values.push(...matrix.asArray());
      }
      add(0, 0, 1, 0.76);
      for (const [x, z, h] of extraTrees) add(x - 0.33, z, h * 0.46, h * 0.38);
      for (const t of MAP_CATALOG.trees)
        add(t.position.x - 0.45, t.position.z, 3, 2.6);
      for (const [i, b] of s.buildings.entries()) {
        const f = MAP_CATALOG.buildings[i].footprint;
        add(b.position.x, b.position.z, f.width * 0.82, f.depth * 0.86);
      }
      s.fixtures.forEach((f, i) => {
        const [w, d] = extent(i, f.turn);
        add(f.x, f.z, w * 1.7, d * 1.7);
      });
      for (const a of s.animals)
        if (!a.stored) {
          const r = species[a.type][3];
          add(a.position.x, a.position.z, r * 1.4, r);
        }
      data = new Float32Array(values);
      ground.thinInstanceSetBuffer('matrix', data, 16, false);
    }
    const { x, z } = s.player.position;
    if (data[12] !== Math.fround(x) || data[14] !== Math.fround(z)) {
      data[12] = x;
      data[14] = z;
      ground.thinInstanceBufferUpdated('matrix');
    }
  };
}
