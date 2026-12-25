import {
  Matrix,
  MeshBuilder,
  StandardMaterial,
  Color3,
  type Scene,
  type ArcRotateCamera,
} from '@babylonjs/core';
import type { GameState, Vec3 } from '../core';
import { route } from '../world/route';
import { center, nearby } from '../systems/farm';
export function destination(
  scene: Scene,
  camera: ArcRotateCamera,
  canvas: HTMLCanvasElement,
  state: GameState,
  blocked: () => boolean,
  arrive: () => void,
) {
  const ring = MeshBuilder.CreateTorus(
    'destination',
    { diameter: 0.95, thickness: 0.075, tessellation: 32 },
    scene,
  );
  const mat = new StandardMaterial('marker', scene);
  mat.disableLighting = true;
  ring.material = mat;
  ring.isPickable = false;
  ring.setEnabled(false);
  let path: Vec3[] = [],
    plot = '',
    down: PointerEvent | undefined,
    invalid = 0;
  const cancel = () => {
    path = [];
    plot = '';
    invalid = 0;
    ring.setEnabled(false);
  };
  const press = (e: PointerEvent) => {
    down = !blocked() && e.button === 0 && e.isPrimary ? e : undefined;
  };
  const release = (e: PointerEvent) => {
    const from = down;
    down = undefined;
    if (
      !from ||
      blocked() ||
      from.pointerId !== e.pointerId ||
      Math.hypot(e.clientX - from.clientX, e.clientY - from.clientY) > 5
    )
      return;
    const ray = scene.createPickingRay(
      e.offsetX,
      e.offsetY,
      Matrix.Identity(),
      camera,
    );
    if (ray.direction.y >= 0) return;
    const p = ray.origin.add(
      ray.direction.scale(-ray.origin.y / ray.direction.y),
    );
    const cell = state.plots.find((a) => {
      if (!a.unlocked) return false;
      const c = center(a);
      return Math.abs(c.x - p.x) < 1.18 && Math.abs(c.z - p.z) < 1.18;
    });
    const { x, z } = cell ? center(cell) : p;
    cancel();
    plot = cell?.id ?? '';
    path = route(state, { x, y: 0, z });
    invalid = path.length ? 0 : 0.65;
    ring.position.set(x, 0.29, z);
    ring.setEnabled(true);
    mat.emissiveColor = invalid
      ? new Color3(1, 0.15, 0.04)
      : new Color3(1, 0.87, 0.22);
  };
  canvas.addEventListener('pointerdown', press);
  canvas.addEventListener('pointerup', release);
  scene.onDisposeObservable.addOnce(() => {
    canvas.removeEventListener('pointerdown', press);
    canvas.removeEventListener('pointerup', release);
  });
  return {
    cancel,
    advance(dt: number, manual: boolean) {
      if (manual || blocked()) {
        cancel();
        return;
      }
      if (invalid > 0) {
        invalid -= dt;
        if (invalid <= 0) cancel();
        return;
      }
      if (!path.length) return;
      const p = state.player.position;
      let remaining = dt * 4.5;
      while (path.length && remaining > 0) {
        const n = path[0],
          dx = n.x - p.x,
          dz = n.z - p.z,
          d = Math.hypot(dx, dz);
        if (d > remaining) {
          p.x += (dx * remaining) / d;
          p.z += (dz * remaining) / d;
          return;
        }
        p.x = n.x;
        p.z = n.z;
        remaining -= d;
        path.shift();
      }
      if (!path.length) {
        const here = nearby(state);
        if (plot && here && typeof here === 'object' && here.id === plot)
          arrive();
        cancel();
      }
    },
  };
}
