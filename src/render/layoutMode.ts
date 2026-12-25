import {
  Camera,
  Color3,
  Matrix,
  MeshBuilder,
  Vector3,
  type Node,
  type Scene,
  type ArcRotateCamera,
} from '@babylonjs/core';
import type { GameState, Vec3 } from '../core';
import { equipment } from '../core/equipment';
import { describe, propose, type Selection } from '../world/relocate';
export interface LayoutStatus {
  label: string;
  issue: string;
  canUndo: boolean;
  handle?: { x: number; y: number };
}
export function layoutMode(
  scene: Scene,
  camera: ArcRotateCamera,
  canvas: HTMLCanvasElement,
  state: GameState,
  display: (s: GameState) => void,
  report: (status: LayoutStatus) => void,
) {
  const { alpha, beta, radius } = camera;
  const fog = scene.fogDensity;
  camera.detachControl();
  camera.inertialAlphaOffset =
    camera.inertialBetaOffset =
    camera.inertialRadiusOffset =
      0;
  camera.mode = Camera.ORTHOGRAPHIC_CAMERA;
  camera.alpha = -Math.PI * 0.32;
  camera.beta = 0.83;
  camera.radius = 42;
  scene.fogDensity = 0.004;
  camera.target.set(0, 0, 0);
  let height = 20;
  const resize = () => {
    const w = (height * canvas.clientWidth) / canvas.clientHeight;
    camera.orthoLeft = -w;
    camera.orthoRight = w;
    camera.orthoTop = height;
    camera.orthoBottom = -height;
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const zoom = (delta: number) => {
    height = Math.max(5, Math.min(32, height + delta));
    resize();
  };
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    if (!e.deltaY) return;
    if (held) rotate(Math.sign(e.deltaY));
    else zoom(Math.sign(e.deltaY) * 1.5);
  };
  const ring = MeshBuilder.CreateLines(
    'destination',
    {
      points: [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
        [-1, -1],
      ].map(([x, z]) => new Vector3(x, 0, z)),
    },
    scene,
  );
  const lines: Vector3[][] = [];
  for (let i = -28; i <= 28; i++)
    lines.push(
      [new Vector3(-28, 0.13, i), new Vector3(28, 0.13, i)],
      [new Vector3(i, 0.13, -28), new Vector3(i, 0.13, 28)],
    );
  const grid = MeshBuilder.CreateLineSystem('lots', { lines }, scene);
  grid.alpha = 0.18;
  const history = [{ ...state }];
  let held: Selection | undefined,
    target: Vec3 | undefined,
    turn = 0,
    issue = '',
    candidate = state;
  let down:
    | {
        x: number;
        y: number;
        ground: Vec3;
        offset?: Vec3;
        drag: boolean;
        active: boolean;
      }
    | undefined;
  const current = () => history[history.length - 1];
  let lastHandle = '';
  function reportPosition() {
    let handle;
    if (held && target) {
      const point = Vector3.Project(
        ring.position,
        Matrix.Identity(),
        scene.getTransformMatrix(),
        camera.viewport.toGlobal(canvas.clientWidth, canvas.clientHeight),
      );
      const yOffset =
        (Math.max(ring.scaling.x, ring.scaling.z) * canvas.clientHeight) /
        (2 * height);
      handle = {
        x: Math.max(25, Math.min(canvas.clientWidth - 25, Math.round(point.x))),
        y: Math.max(
          25,
          Math.min(
            canvas.clientHeight - 25,
            Math.round(point.y + yOffset + 23),
          ),
        ),
      };
    }
    const status = {
      label: held ? describe(candidate, held).label : '',
      issue,
      canUndo: history.length > 1,
      handle,
    };
    const key = JSON.stringify(status);
    if (lastHandle !== key) {
      lastHandle = key;
      report(status);
    }
  }
  const sync = scene.onAfterRenderObservable.add(() => {
    if (held) reportPosition();
  });
  function preview() {
    candidate = current();
    issue = '';
    grid.setEnabled(!!held);
    ring.setEnabled(!!held);

    if (held && target) {
      const result = propose(current(), held, target, turn);
      candidate = result.next;
      issue = result.reason;
      const info = describe(candidate, held);

      ring.position.set(target.x, 0.31, target.z);
      ring.scaling.set(info.w + 0.2, 1, info.d + 0.2);
      ring.rotation.y = info.angle;
      ring.color = issue ? new Color3(1, 0.05, 0.02) : new Color3(0.1, 1, 0.45);
    }
    display(candidate);
    canvas.style.cursor = held ? 'grabbing' : 'grab';
    reportPosition();
  }
  const cancel = () => {
    held = undefined;
    turn = 0;
    target = undefined;
    preview();
  };
  const place = () => {
    if (!held || issue) return;
    history.push(candidate);
    cancel();
  };
  function hold(item: Selection) {
    held = item;
    turn = 0;
    target = describe(current(), item).p;
    preview();
  }
  function identify(node: Node | null): Selection | undefined {
    while (node) {
      const name = node.name;
      const b = current().buildings.findIndex((o) => 'anchor.' + o.id === name);
      if (b >= 0) return { kind: 'building', index: b };
      const f = equipment.findIndex(([key]) => 'kit.' + key === name);
      if (f >= 0) return { kind: 'fixture', index: f };
      const a = current().animals.findIndex((o) => !o.stored && o.id === name);
      if (a >= 0) return { kind: 'animal', index: a };
      node = node.parent;
    }
  }
  function ground(x: number, y: number) {
    const ray = scene.createPickingRay(x, y, Matrix.Identity(), camera);
    return ray.origin.add(ray.direction.scale(-ray.origin.y / ray.direction.y));
  }
  const start = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return;
    const x = e.offsetX,
      y = e.offsetY,
      active = !!held;
    canvas.setPointerCapture(e.pointerId);
    down = { x, y, active, drag: false, ground: ground(x, y) };
    {
      const hit = scene.pick(
        x,
        y,
        (m) => m.isVisible && m.isEnabled() && !!identify(m),
        false,
        camera,
      );
      const item = identify(hit.pickedMesh);
      if (item && !held) hold(item);
      if (
        item &&
        target &&
        item.kind === held?.kind &&
        item.index === held.index
      ) {
        down.offset = {
          x: target.x - down.ground.x,
          y: 0,
          z: target.z - down.ground.z,
        };
      }
    }
  };
  const move = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    const x = e.offsetX,
      y = e.offsetY;
    if (down && Math.hypot(x - down.x, y - down.y) > 5) down.drag = true;
    const p = ground(x, y);
    if (down && !held && down.drag) {
      camera.target.set(
        Math.max(-28, Math.min(28, camera.target.x + down.ground.x - p.x)),
        0,
        Math.max(-28, Math.min(28, camera.target.z + down.ground.z - p.z)),
      );
    } else if (held && down && (down.drag || (down.active && !down.offset))) {
      const x = Math.round(p.x + (down.offset?.x ?? 0)),
        z = Math.round(p.z + (down.offset?.z ?? 0));
      if (x !== target?.x || z !== target.z) {
        target = { x, y: 0, z };
        preview();
      }
    }
  };
  const end = (e: PointerEvent) => {
    if (!down || !e.isPrimary) return;
    move(e);
    if (held && (down.active || down.drag)) place();
    down = undefined;
  };
  const stop = () => {
    down = undefined;
    cancel();
  };
  const rotate = (direction = 1) => {
    if (held) {
      turn = (turn + direction + 4) % 4;
      preview();
    }
  };
  const undo = () => {
    if (!held && history.length > 1) history.pop();
    cancel();
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Escape') stop();
    if (e.key.toLowerCase() === 'r') rotate();
  };
  canvas.addEventListener('pointerdown', start);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', stop);
  canvas.addEventListener('wheel', wheel, { passive: false });
  window.addEventListener('keydown', key);
  preview();
  return {
    zoom,
    rotate,
    undo,
    cancel,
    place,
    hold,
    apply() {
      const s = current();
      state.fixtures = s.fixtures;
      state.animals = s.animals;
      state.buildings = s.buildings;
    },
    close() {
      canvas.removeEventListener('pointerdown', start);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', end);
      canvas.removeEventListener('pointercancel', stop);
      canvas.removeEventListener('wheel', wheel);
      window.removeEventListener('keydown', key);
      scene.onAfterRenderObservable.remove(sync);
      canvas.style.cursor = '';
      observer.disconnect();
      grid.dispose();
      ring.dispose();
      scene.fogDensity = fog;
      camera.mode = Camera.PERSPECTIVE_CAMERA;
      camera.alpha = alpha;
      camera.beta = beta;
      camera.radius = radius;
      camera.attachControl(canvas, true);
      display(state);
    },
  };
}
