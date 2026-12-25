import type { FarmKit } from './kit';
import { specs, finishes, type Paint } from '../world/placement';
import type { BuildingState } from '../core';
import { barn, market } from './outbuildings';
import { cottage } from './cottage';
import { valley } from './valley';
import {
  Color3,
  Matrix,
  Mesh,
  MeshBuilder,
  Quaternion,
  StandardMaterial,
  TransformNode,
  Vector3,
  type Scene,
  type ShadowGenerator,
} from '@babylonjs/core';
import type { EntityId, RealityId } from '../core/types';
import { MAP_CATALOG } from '../data';
import type { RealityRegistry } from '../systems/realityRegistry';
import {
  buildFarmAnchors,
  buildPerimeterFenceRecipes,
  CHUNK_SIZE_METERS,
  CHUNKS_PER_AXIS,
  HALF_WORLD_METERS,
  type WorldEntityAnchor,
} from '../world';

interface EntityRenderNode {
  anchor: WorldEntityAnchor;
  root: TransformNode;
  visualChild: TransformNode | null;
  colliderBox: Mesh;
}

function hex(value: string): Color3 {
  return Color3.FromHexString(value);
}

/** Fixed anchors with interchangeable models and a batched landscape. */
export class RealityRenderer {
  private readonly scene: Scene;
  private readonly registry: RealityRegistry;
  private readonly shadowGenerator: ShadowGenerator | null;

  private readonly entities = new Map<EntityId, EntityRenderNode>();
  private readonly staticMats = new Map<string, StandardMaterial>();

  private groundMesh!: Mesh;
  private pathMeshes: Mesh[] = [];
  private plotSlotMeshes: Mesh[] = [];
  private fenceMesh!: Mesh;
  private chunkGridNode!: TransformNode;
  private boundsVisible = false;
  private chunkGridVisible = true;
  private currentRealityId?: RealityId;

  constructor(
    scene: Scene,
    registry: RealityRegistry,
    shadowGenerator: ShadowGenerator | null,
  ) {
    this.scene = scene;
    this.registry = registry;
    this.shadowGenerator = shadowGenerator;
    this.buildStaticWorld();
    this.setChunkGridVisible(false);
    this.buildFixedAnchors();
    this.applyReality('normal');
  }

  private getOrCreateStaticMat(
    name: string,
    colorHex: string,
    specular = 0.05,
  ): StandardMaterial {
    let mat = this.staticMats.get(name);
    if (!mat) {
      mat = new StandardMaterial(`mat.${name}`, this.scene);
      mat.diffuseColor = hex(colorHex);
      mat.specularColor = new Color3(specular, specular, specular);
      this.staticMats.set(name, mat);
    }
    return mat;
  }

  private buildStaticWorld(): void {
    // 1. Ground 64 x 64 m
    this.groundMesh = MeshBuilder.CreateGround(
      'world.ground',
      {
        width: MAP_CATALOG.worldSizeMeters,
        height: MAP_CATALOG.worldSizeMeters,
        subdivisions: 1,
      },
      this.scene,
    );
    this.groundMesh.receiveShadows = true;
    this.groundMesh.material = this.getOrCreateStaticMat(
      'ground',
      '#6e8e62',
      0.02,
    );

    // 2. Subtle outer skirt so horizon feels grounded without heavy geometry
    const skirt = MeshBuilder.CreateGround(
      'world.skirt',
      { width: 220, height: 220, subdivisions: 1 },
      this.scene,
    );
    skirt.position.y = -0.14;
    skirt.material = this.getOrCreateStaticMat('skirt', '#5c7852', 0.0);

    // 3. Central paths
    const pathMat = this.getOrCreateStaticMat('path', '#b39671', 0.03);
    for (const p of MAP_CATALOG.paths) {
      const dx = p.to.x - p.from.x;
      const dz = p.to.z - p.from.z;
      const length = Math.hypot(dx, dz);
      const mesh = MeshBuilder.CreateBox(
        p.id,
        { width: p.width, height: 0.06, depth: length },
        this.scene,
      );
      mesh.position.set((p.from.x + p.to.x) / 2, 0.03, (p.from.z + p.to.z) / 2);
      mesh.rotation.y = Math.atan2(dx, dz);
      mesh.receiveShadows = true;
      mesh.material = pathMat;
      this.pathMeshes.push(mesh);
    }

    // 4. Batch the unlocked plots. Expansion slots stay off the field.
    const { origin, columns, initialRows, spacingX, spacingZ } =
      MAP_CATALOG.plotGrid;
    const totalRows = initialRows;
    const soilMat = this.getOrCreateStaticMat('soil', '#6f513b', 0.02);
    const lockedMat = this.getOrCreateStaticMat('soil.locked', '#5d6b57', 0.01);

    for (let row = 0; row < totalRows; row += 1) {
      for (let col = 0; col < columns; col += 1) {
        const index = row * columns + col;
        const isUnlocked = index < MAP_CATALOG.initialPlotCount;
        const slot = MeshBuilder.CreateBox(
          `plot.slot.${row}.${col}`,
          {
            width: MAP_CATALOG.plotCellSizeMeters,
            height: isUnlocked ? 0.1 : 0.04,
            depth: MAP_CATALOG.plotCellSizeMeters,
          },
          this.scene,
        );
        slot.position.set(
          origin.x + col * spacingX,
          isUnlocked ? 0.05 : 0.02,
          origin.z - row * spacingZ,
        );
        slot.receiveShadows = true;
        slot.material = isUnlocked ? soilMat : lockedMat;
        this.plotSlotMeshes.push(slot);
      }
    }

    const soil = Mesh.MergeMeshes(this.plotSlotMeshes, true);
    if (soil) {
      soil.receiveShadows = true;
      this.plotSlotMeshes = [soil];
    }
    // 5. Perimeter fences rendered via Thin Instances (1 draw call for entire border)
    const fenceRecipes = buildPerimeterFenceRecipes();
    const post = MeshBuilder.CreateBox(
      'post',
      { width: 0.22, height: 1.15, depth: 0.22 },
      this.scene,
    );
    const rails = [-0.24, 0.24].map((y) => {
      const beam = MeshBuilder.CreateBox(
        'rail',
        { width: 4, height: 0.15, depth: 0.12 },
        this.scene,
      );
      beam.position.y = y;
      return beam;
    });
    this.fenceMesh = Mesh.MergeMeshes([post, ...rails], true)!;
    this.fenceMesh.material = this.getOrCreateStaticMat(
      'wood',
      '#7e5a3b',
      0.04,
    );
    const matrices = new Float32Array(fenceRecipes.length * 16);
    fenceRecipes.forEach((recipe, idx) => {
      const q = Quaternion.RotationAxis(Vector3.Up(), recipe.rotationY);
      const m = Matrix.Compose(
        Vector3.One(),
        q,
        new Vector3(recipe.position.x, 0.575, recipe.position.z),
      );
      m.copyToArray(matrices, idx * 16);
    });
    this.fenceMesh.thinInstanceSetBuffer('matrix', matrices, 16, true);
    this.fenceMesh.alwaysSelectAsActiveMesh = true;

    // 6. Optional 16x16m Chunk Grid overlay (toggleable in inspector)
    this.chunkGridNode = new TransformNode('world.chunkGrid', this.scene);
    const linePoints: Vector3[][] = [];
    for (let i = 0; i <= CHUNKS_PER_AXIS; i += 1) {
      const coord = -HALF_WORLD_METERS + i * CHUNK_SIZE_METERS;
      linePoints.push([
        new Vector3(coord, 0.09, -HALF_WORLD_METERS),
        new Vector3(coord, 0.09, HALF_WORLD_METERS),
      ]);
      linePoints.push([
        new Vector3(-HALF_WORLD_METERS, 0.09, coord),
        new Vector3(HALF_WORLD_METERS, 0.09, coord),
      ]);
    }
    const gridLines = MeshBuilder.CreateLineSystem(
      'world.chunkGrid.lines',
      { lines: linePoints },
      this.scene,
    );
    gridLines.color = new Color3(0.95, 0.96, 0.92);
    gridLines.alpha = 0.28;
    gridLines.parent = this.chunkGridNode;
  }

  private buildFixedAnchors(): void {
    const anchors = buildFarmAnchors();
    const colliderMat = new StandardMaterial('mat.collider.wire', this.scene);
    colliderMat.diffuseColor = new Color3(0.98, 0.72, 0.25);
    colliderMat.emissiveColor = new Color3(0.98, 0.72, 0.25);
    colliderMat.wireframe = true;
    colliderMat.alpha = 0.65;

    for (const anchor of anchors) {
      const root = new TransformNode(`anchor.${anchor.id}`, this.scene);
      root.position.set(
        anchor.position.x,
        anchor.position.y,
        anchor.position.z,
      );
      root.rotation.y = anchor.rotationY;

      const colliderBox = MeshBuilder.CreateBox(
        `collider.${anchor.id}`,
        {
          width: anchor.collider.size.width,
          height: anchor.collider.size.height,
          depth: anchor.collider.size.depth,
        },
        this.scene,
      );
      colliderBox.position.set(
        anchor.collider.centerOffset.x,
        anchor.collider.centerOffset.y,
        anchor.collider.centerOffset.z,
      );
      colliderBox.material = colliderMat;
      colliderBox.isVisible = this.boundsVisible;
      colliderBox.parent = root;

      this.entities.set(anchor.id, {
        anchor,
        root,
        visualChild: null,
        colliderBox,
      });
    }
  }

  private disposeVisualChild(node: EntityRenderNode): void {
    if (node.visualChild) {
      node.visualChild.dispose(false, false);
      node.visualChild = null;
    }
  }

  private registerShadowCaster(mesh: Mesh): void {
    if (this.shadowGenerator) {
      this.shadowGenerator.addShadowCaster(mesh);
    }
  }

  private landscape?: Mesh;
  private kit?: FarmKit;
  installKit(kit: FarmKit) {
    this.kit = kit;
    const id = this.currentRealityId!;
    this.currentRealityId = undefined;
    this.applyReality(id);
  }

  public applyReality(realityId: RealityId): void {
    if (this.currentRealityId === realityId) return;
    this.currentRealityId = realityId;
    const def = this.registry.get(realityId);

    // Update static shared terrain palette (no mesh rebuild needed!)
    const groundMat = this.staticMats.get('ground');
    if (groundMat) groundMat.diffuseColor = hex(def.palette.ground);
    const skirtMat = this.staticMats.get('skirt');
    if (skirtMat) skirtMat.diffuseColor = hex(def.palette.ground).scale(0.84);
    const pathMat = this.staticMats.get('path');
    if (pathMat) pathMat.diffuseColor = hex(def.palette.path);
    const soilMat = this.staticMats.get('soil');
    if (soilMat) soilMat.diffuseColor = hex(def.palette.soil);
    const woodMat = this.staticMats.get('wood');
    if (woodMat) woodMat.diffuseColor = hex(def.palette.wood);

    // Swap visual children inside each fixed entity root

    this.landscape?.dispose();
    this.kit?.show(realityId === 'normal');
    this.landscape = valley(
      realityId,
      !!this.kit && realityId === 'normal',
    ).bake(this.scene, 'valley');
    this.registerShadowCaster(this.landscape);

    for (const node of this.entities.values()) this.paintNode(node);
  }

  private colors: Paint = {};
  private paintNode(node: EntityRenderNode) {
    const { logicalId, id } = node.anchor;
    if (logicalId === 'tree.oak') return;
    this.disposeVisualChild(node);
    if (
      this.kit &&
      this.currentRealityId === 'normal' &&
      this.colors[id] === 5 &&
      logicalId !== 'building.market'
    ) {
      const home = logicalId === 'building.home';
      const child = this.kit.put(
        home ? 'maison' : 'grange',
        0,
        home ? 0.9 : 0,
        home ? 0.77 : 0.86,
        node.root,
      );
      child.rotation.y = Math.PI;
      node.visualChild = child;
      return;
    }
    const model =
      logicalId === 'building.home'
        ? cottage
        : logicalId === 'building.barn'
          ? barn
          : market;
    const mesh = model(
      this.currentRealityId!,
      finishes[this.colors[id] ?? 0],
    ).bake(this.scene, id);
    mesh.parent = node.root;
    node.visualChild = mesh;
    this.registerShadowCaster(mesh);
  }
  public arrange(buildings: BuildingState[], paint: Paint) {
    for (const b of buildings) {
      const node = this.entities.get(b.id)!;
      node.root.position.copyFromFloats(b.position.x, 0, b.position.z);
      node.root.rotation.y = specs(b).rotationY;
      const finish = paint[b.id] ?? 0;
      if ((this.colors[b.id] ?? 0) !== finish) {
        this.colors[b.id] = finish;
        this.paintNode(node);
      }
    }
  }

  public setChunkGridVisible(visible: boolean): void {
    this.chunkGridVisible = visible;
    this.chunkGridNode.setEnabled(visible);
  }

  public isChunkGridVisible(): boolean {
    return this.chunkGridVisible;
  }

  public setBoundsVisible(visible: boolean): void {
    this.boundsVisible = visible;
    for (const node of this.entities.values()) {
      node.colliderBox.isVisible = visible;
    }
  }

  public isBoundsVisible(): boolean {
    return this.boundsVisible;
  }

  public dispose(): void {
    for (const node of this.entities.values()) {
      this.disposeVisualChild(node);
      node.colliderBox.dispose();
      node.root.dispose();
    }
    this.landscape?.dispose();
    this.entities.clear();

    for (const mat of this.staticMats.values()) {
      mat.dispose();
    }
    this.staticMats.clear();
    this.pathMeshes.length = 0;
    this.plotSlotMeshes.length = 0;
  }
}
