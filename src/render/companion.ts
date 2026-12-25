import {
  TransformNode,
  type AnimationGroup,
  type Scene,
  type ShadowGenerator,
} from '@babylonjs/core';
import type { GameState } from '../core';
import { canWalk, clearOfEquipment } from '../world/walk';
import type { AssetManager } from './assetManager';

export const friends = [
  ['Horse', 'Cheval bai', 0.49],
  ['Horse_White', 'Cheval blanc', 0.49],
  ['Donkey', 'Âne', 0.44],
  ['Alpaca', 'Alpaga', 0.34],
  ['Husky', 'Husky', 0.32],
  ['ShibaInu', 'Shiba inu', 0.27],
  ['Cow', 'Vache', 0.4],
  ['Bull', 'Taureau', 0.44],
  ['Fox', 'Renard', 0.28],
  ['Deer', 'Biche', 0.38],
  ['Stag', 'Cerf', 0.48],
  ['Wolf', 'Loup', 0.42],
] as const;

export class Companion {
  private request = 0;
  private current?: {
    root: TransformNode;
    id: string;
    clips: AnimationGroup[];
    active?: AnimationGroup;
  };
  private rest = 0;
  constructor(
    private scene: Scene,
    private assets: AssetManager,
    private shadow: ShadowGenerator,
    private state: GameState,
  ) {}
  private clear() {
    const old = this.current;
    if (!old) return;
    for (const m of old.root.getChildMeshes())
      this.shadow.removeShadowCaster(m);
    this.assets.release(old.id, 'friend');
    old.root.dispose();
    this.current = undefined;
  }
  async choose(index: number) {
    const token = ++this.request;
    const choice = friends[index];
    if (!choice) {
      this.clear();
      return;
    }
    const [name, , scale] = choice,
      id = 'ferme.' + name;
    if (this.current?.id === id) return;
    const model = await this.assets.acquire(
      id,
      '/assets/ferme/' + name + '.glb',
      'friend',
    );
    if (token !== this.request || this.scene.isDisposed) {
      this.assets.release(id, 'friend');
      return;
    }
    this.clear();
    const root = new TransformNode('friend.' + name, this.scene);
    root.scaling.setAll(scale);
    for (const material of model.materials) material.fogEnabled = false;
    model.addAllToScene();
    for (const node of model.rootNodes) node.parent = root;
    for (const m of model.meshes) {
      m.receiveShadows = true;
      this.shadow.addShadowCaster(m, false);
    }
    for (const a of model.animationGroups) a.stop();
    this.current = { root, id, clips: model.animationGroups };
    this.place(root);
  }
  private place(root: TransformNode) {
    const { x, z } = this.state.player.position;
    root.position.set(x, 0, z);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        px = x + 2.1 * Math.cos(a),
        pz = z + 2.1 * Math.sin(a);
      if (clearOfEquipment(px, pz) && canWalk(px, pz, this.state.buildings)) {
        root.position.set(px, 0, pz);
        break;
      }
    }
    root.rotation.y = 2.15;
    this.rest = 0;
  }
  update(dt: number, reduced: boolean) {
    const f = this.current;
    if (!f) return;
    const normal = this.state.reality.activeId === 'normal';
    f.root.setEnabled(normal);
    if (!normal || reduced || dt === 0) {
      f.active?.pause();
      return;
    }
    const pos = f.root.position,
      p = this.state.player.position;
    const dx = p.x - pos.x,
      dz = p.z - pos.z,
      d = Math.hypot(dx, dz);
    let moving = false;
    if (d > 8) this.place(f.root);
    else if (d > 2.15) {
      const step = Math.min(d - 2, dt * 4.8) / d;
      const x = pos.x + step * dx,
        z = pos.z + step * dz;
      if (clearOfEquipment(x, z) && canWalk(x, z, this.state.buildings)) {
        pos.set(x, 0, z);
        f.root.rotation.y = Math.atan2(dx, dz);
        moving = true;
      }
    }
    this.rest = moving ? 0 : this.rest + dt;
    const clip = moving ? 'Walk' : this.rest % 14 > 8 ? 'Eating' : 'Idle';
    const next = f.clips.find((a) => a.name.endsWith('|' + clip));
    if (next !== f.active) {
      f.active?.stop();
      f.active = next;
    }
    if (next && !next.isPlaying) next.play(true);
  }
}
