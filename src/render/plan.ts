import {
  Camera,
  Color3,
  Matrix,
  MeshBuilder,
  Vector3,
  type ArcRotateCamera,
  type Scene,
} from '@babylonjs/core';
import { Atelier } from './atelier';
import { blocked, specs, type Paint } from '../world/placement';
import type { GameState, BuildingState, Vec3 } from '../core';
import type { RealityRenderer } from './realityRenderer';

export function openPlan(
  scene: Scene,
  camera: ArcRotateCamera,
  canvas: HTMLCanvasElement,
  view: RealityRenderer,
  choose: (v: Vec3) => void,
) {
  const { alpha, beta, radius } = camera;
  camera.detachControl();
  camera.inertialAlphaOffset =
    camera.inertialBetaOffset =
    camera.inertialRadiusOffset =
      0;
  camera.mode = Camera.ORTHOGRAPHIC_CAMERA;
  camera.alpha = -Math.PI / 2;
  camera.beta = 0.42;
  camera.radius = 42;
  camera.target.set(0, 0, 0);
  let zoom = 0;
  const resize = () => {
    const aspect = canvas.clientWidth / canvas.clientHeight;
    const h = zoom || Math.max(40, 34 / aspect);
    camera.orthoLeft = -h * aspect;
    camera.orthoRight = h * aspect;
    camera.orthoTop = h;
    camera.orthoBottom = -h;
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const lines: Vector3[][] = [];
  for (let i = -28; i <= 28; i += 2) {
    lines.push(
      [new Vector3(i, 0.14, -28), new Vector3(i, 0.14, 28)],
      [new Vector3(-28, 0.14, i), new Vector3(28, 0.14, i)],
    );
  }
  const grid = MeshBuilder.CreateLineSystem('survey', { lines }, scene);
  grid.color = new Color3(0.95, 1, 0.8);
  grid.alpha = 0.38;
  const outline = MeshBuilder.CreateLines(
    'site',
    {
      points: [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1],
      ].map(([x, z]) => new Vector3(x, 0, z)),
    },
    scene,
  );
  const ground = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    const { origin, direction } = scene.createPickingRay(
      e.clientX - rect.left,
      e.clientY - rect.top,
      Matrix.Identity(),
      camera,
    );
    const hit = origin.add(direction.scale(-origin.y / direction.y));
    return { x: Math.round(hit.x), z: Math.round(hit.z), y: 0 };
  };
  const pick = (e: PointerEvent) => {
    if (e.button === 0) choose(ground(e));
  };
  const hover = outline.clone('placement');
  hover.color = new Color3(0.2, 1, 0.72);
  hover.setEnabled(false);
  let corner: Vec3 | null = null;
  const pointer = (e: PointerEvent) => {
    if (!zoom) return;
    const p = ground(e),
      a = corner ?? p;
    hover.position.set((a.x + p.x) / 2, 0.25, (a.z + p.z) / 2);
    hover.scaling.set(
      corner ? Math.max(0.06, Math.abs(a.x - p.x) / 2) : 0.48,
      1,
      corner ? Math.max(0.06, Math.abs(a.z - p.z) / 2) : 0.48,
    );
    hover.setEnabled(true);
  };
  canvas.addEventListener('pointermove', pointer);
  canvas.addEventListener('pointerdown', pick);
  let cells: ReturnType<Atelier['bake']> | undefined;
  let lastId = '';
  return {
    pasture(x: number, z: number, h: number, focus: Vec3 | null, size: number) {
      corner = size === 0.36 ? focus : null;
      hover.setEnabled(false);
      zoom = h;
      resize();
      camera.beta = 0.62;
      camera.target.set(x, 0, z);
      outline.setEnabled(!!focus);
      if (focus) {
        outline.position.set(focus.x, 0.27, focus.z);
        outline.scaling.set(size, 1, size);
        outline.color = new Color3(1, 0.85, 0.2);
      }
    },
    preview(
      state: GameState,
      selected: BuildingState,
      paint: Paint,
      valid: boolean,
    ) {
      if (lastId !== selected.id) {
        cells?.dispose();
        const tiles = new Atelier();
        for (let x = -28; x <= 28; x++)
          for (let z = -28; z <= 28; z++) {
            if (!blocked(state, selected, { x, y: 0, z }))
              tiles.box('#69f9b0', x, 0.16, z, 0.82, 0.04, 0.82);
          }
        cells = tiles.bake(scene, 'available');
        lastId = selected.id;
      }
      view.arrange(
        state.buildings.map((b) => (b.id === selected.id ? selected : b)),
        paint,
      );
      const { rotationY, footprint: f } = specs(selected);
      outline.position.set(selected.position.x, 0.28, selected.position.z);
      outline.scaling.set(f.width / 2 + 0.7, 1, f.depth / 2 + 0.7);
      outline.rotation.y = rotationY;
      outline.color = valid
        ? new Color3(0.5, 1, 0.65)
        : new Color3(1, 0.12, 0.08);
    },
    close() {
      cells?.dispose();
      hover.dispose();
      canvas.removeEventListener('pointermove', pointer);
      grid.dispose();
      outline.dispose();
      observer.disconnect();
      canvas.removeEventListener('pointerdown', pick);
      camera.mode = Camera.PERSPECTIVE_CAMERA;
      camera.alpha = alpha;
      camera.beta = beta;
      camera.radius = radius;
      camera.attachControl(canvas, true);
    },
  };
}
