import {
  Matrix,
  Vector3,
  MeshBuilder,
  StandardMaterial,
  Color3,
  type Scene,
  type ArcRotateCamera,
} from '@babylonjs/core';
import type { GameState, Vec3, PlotState, CropId } from '../core';
import { route } from '../world/route';
import { center, nearby, fieldStroke } from '../systems/farm';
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
  let brush = false,
    seed: CropId = 'carrot',
    hover: PointerEvent | undefined;
  let jobs: PlotState[] = [],
    stage: PlotState['stage'] | undefined;
  const borders = Array.from({ length: 4 }, (_, i) => {
    const points = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
      [-1, -1],
    ].map(([x, z]) => new Vector3(x * 1.13, 0.27, z * 1.13));
    const line = MeshBuilder.CreateTube(
      'stroke' + i,
      { path: points, radius: 0.048, tessellation: 6 },
      scene,
    );
    line.material = mat;
    line.isPickable = false;
    line.setEnabled(false);
    return line;
  });
  function highlight(tiles: PlotState[]) {
    borders.forEach((line, i) => {
      const tile = tiles[i];
      line.setEnabled(!!tile);
      if (tile) {
        const c = center(tile);
        line.position.set(c.x, 0, c.z);
      }
    });
  }
  let path: Vec3[] = [],
    plot = '',
    down: PointerEvent | undefined,
    invalid = 0;
  const cancel = () => {
    jobs = [];
    stage = undefined;
    highlight([]);
    hover = undefined;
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
    const hit = pick(e);
    if (!hit) return;
    const { cell, p } = hit;
    cancel();
    if (brush && cell) {
      jobs = fieldStroke(state, cell, seed);
      stage = cell.stage;
      if (jobs.length) {
        next();
        return;
      }
    }
    go(cell ?? p);
  };
  function pick(e: PointerEvent) {
    const ray = scene.createPickingRay(
      e.offsetX,
      e.offsetY,
      Matrix.Identity(),
      camera,
    );
    if (ray.direction.y >= 0) return undefined;
    const p = ray.origin.add(
      ray.direction.scale(-ray.origin.y / ray.direction.y),
    );
    const cell = state.plots.find((a) => {
      if (!a.unlocked) return false;
      const c = center(a);
      return Math.abs(c.x - p.x) < 1.18 && Math.abs(c.z - p.z) < 1.18;
    });
    return { cell, p };
  }
  function next() {
    while (jobs.length) {
      if (jobs[0].stage === stage) {
        go(jobs[0]);
        if (path.length) {
          highlight(jobs);
          return;
        }
      }
      jobs.shift();
    }
    if (!invalid) cancel();
    else highlight([]);
  }
  function go(target: PlotState | Vector3) {
    const cell = 'cell' in target ? target : undefined;
    const { x, z } = 'cell' in target ? center(target) : target;
    plot = cell?.id ?? '';
    path = route(state, { x, y: 0, z });
    invalid = path.length ? 0 : 0.65;
    ring.position.set(x, 0.29, z);
    ring.setEnabled(true);
    mat.emissiveColor = invalid
      ? new Color3(1, 0.15, 0.04)
      : new Color3(1, 0.87, 0.22);
  }
  const move = (e: PointerEvent) => {
    hover = e.buttons === 0 && e.pointerType !== 'touch' ? e : undefined;
  };
  const leave = () => {
    hover = undefined;
  };
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerleave', leave);
  canvas.addEventListener('pointerdown', press);
  canvas.addEventListener('pointerup', release);
  scene.onDisposeObservable.addOnce(() => {
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerleave', leave);
    canvas.removeEventListener('pointerdown', press);
    canvas.removeEventListener('pointerup', release);
  });
  return {
    cancel,
    setBrush(active: boolean, crop: CropId) {
      cancel();
      brush = active;
      seed = crop;
    },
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
      if (!path.length) {
        if (brush) {
          const tile = hover && pick(hover)?.cell;
          mat.emissiveColor.set(0.45, 1, 0.65);
          highlight(tile ? fieldStroke(state, tile, seed) : []);
        }
        return;
      }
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
        if (
          plot &&
          here &&
          typeof here === 'object' &&
          here.id === plot &&
          (!stage || here.stage === stage)
        )
          arrive();
        if (jobs.length) {
          jobs.shift();
          next();
          return;
        }
        cancel();
      }
    },
  };
}
