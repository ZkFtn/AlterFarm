import {
  TransformNode,
  type Scene,
  type ShadowGenerator,
} from '@babylonjs/core';
import type { GameState } from '../core';
import { walk } from '../world/walk';
import { Atelier } from './atelier';

export function farmer(
  scene: Scene,
  shadow: ShadowGenerator,
  state: GameState,
  advance: (dt: number, manual: boolean) => void,
) {
  const p = state.player.position;
  const root = new TransformNode('farmer', scene),
    body = new Atelier();
  const skin = '#ffa56d',
    hair = '#542e34',
    denim = '#25536b',
    straw = '#ffbd4e';
  body.oval('#ff6845', 0, 0.94, 0, 0.74, 0.81, 0.55);
  body.oval(denim, 0, 0.79, 0, 0.72, 0.57, 0.61);
  body.oval(hair, 0, 1.54, 0.04, 0.96, 0.94, 0.9);
  body.oval(skin, 0, 1.49, -0.125, 0.89, 0.81, 0.83);
  body.drum(straw, 0, 1.9, 0, 1.52, 0.107, 1.52);
  body.oval(straw, 0, 1.97, 0, 1, 0.72, 1);
  body.drum('#d45435', 0, 2.04, 0, 1.012, 0.14, 1.012);
  body.oval('#fce9bc', 0.44, 2.1, -0.25, 0.25, 0.24, 0.23);
  body.box('#b36b36', 0, 0.98, 0.32, 0.57, 0.57, 0.29);
  const limbs: { mesh: TransformNode; sign: number }[] = [];
  for (const s of [-1, 1]) {
    body.oval(hair, s * 0.18, 1.53, -0.508, 0.075, 0.14, 0.065);
    body.oval('#ef755f', s * 0.26, 1.44, -0.455, 0.12, 0.067, 0.07);
    body.box(denim, s * 0.18, 1.03, -0.245, 0.1, 0.43, 0.09);
    body.oval(straw, s * 0.18, 1, -0.308, 0.08, 0.08, 0.06);
    for (const arm of [true, false]) {
      const part = new Atelier();
      part.oval(arm ? '#ff6845' : denim, 0, -0.19, 0, 0.285, 0.5, 0.29);
      part.oval(
        arm ? skin : hair,
        0,
        -0.415,
        -0.048,
        0.29,
        0.28,
        arm ? 0.29 : 0.44,
      );
      const mesh = part.bake(scene, arm ? 'arm' : 'boot');
      mesh.parent = root;
      mesh.position.set(s * (arm ? 0.39 : 0.185), arm ? 1.14 : 0.56, 0);
      limbs.push({ mesh, sign: arm ? s : -s });
    }
  }
  const torso = body.bake(scene, 'straw-hat');
  torso.parent = root;
  for (const mesh of root.getChildMeshes()) shadow.addShadowCaster(mesh);
  const keys = new Set<string>();
  // Preserve short taps between two renders on slower devices.
  const pressed = new Set<string>();
  const down = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    keys.add(key);
    pressed.add(key);
  };
  const up = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
  const blur = () => {
    keys.clear();
    pressed.clear();
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);
  root.onDisposeObservable.addOnce(() => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    window.removeEventListener('blur', blur);
  });
  const held = (...k: string[]) =>
    Number(k.some((key) => keys.has(key) || pressed.has(key)));
  let phase = 0,
    time = 0;
  return (dt: number, alpha: number, reduced: boolean) => {
    const f = held('w', 'z', 'arrowup') - held('s', 'arrowdown'),
      r = held('d', 'arrowright') - held('a', 'q', 'arrowleft');
    pressed.clear();
    const a = Math.cos(alpha),
      b = Math.sin(alpha),
      speed = (dt * 4.5) / (Math.hypot(f, r) || 1);
    const x = p.x,
      z = p.z;
    advance(dt, !!(f || r));
    walk(p, (-a * f - b * r) * speed, (-b * f + a * r) * speed, state);
    const distance = Math.hypot(p.x - x, p.z - z);
    if (distance) root.rotation.y = Math.atan2(x - p.x, z - p.z);
    phase += distance * 3;
    time += dt;
    for (const { mesh, sign } of limbs)
      mesh.rotation.x = distance ? sign * Math.sin(phase) * 0.61 : 0;
    torso.position.y = reduced
      ? 0
      : distance
        ? Math.abs(Math.sin(phase)) * 0.075
        : Math.sin(time * 3) * 0.024;
    root.position.set(p.x, 0.065, p.z);
  };
}
