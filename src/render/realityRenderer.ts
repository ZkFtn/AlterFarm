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

/**
 * RealityRenderer (Phase P0).
 * Maintient une table `entityId -> root fixe (transform + collider) -> enfant visuel remplaçable`.
 * En P0, les enfants visuels sont des volumes géométriques stylisés de diagnostic
 * démontrant une vraie métamorphose de silhouette et de palette sans recréer la scène.
 */
export class RealityRenderer {
  private readonly scene: Scene;
  private readonly registry: RealityRegistry;
  private readonly shadowGenerator: ShadowGenerator | null;

  private readonly entities = new Map<EntityId, EntityRenderNode>();
  private readonly staticMats = new Map<string, StandardMaterial>();
  private readonly dynamicVisualMaterials: StandardMaterial[] = [];

  private groundMesh!: Mesh;
  private pathMeshes: Mesh[] = [];
  private plotSlotMeshes: Mesh[] = [];
  private fenceMesh!: Mesh;
  private chunkGridNode!: TransformNode;
  private boundsVisible = false;
  private chunkGridVisible = true;
  private currentRealityId: RealityId = 'normal';
  private animationTimeSec = 0;

  constructor(
    scene: Scene,
    registry: RealityRegistry,
    shadowGenerator: ShadowGenerator | null,
  ) {
    this.scene = scene;
    this.registry = registry;
    this.shadowGenerator = shadowGenerator;
    this.buildStaticWorld();
    this.buildFixedAnchors();
    this.applyReality('normal');
  }

  private getOrCreateStaticMat(name: string, colorHex: string, specular = 0.05): StandardMaterial {
    let mat = this.staticMats.get(name);
    if (!mat) {
      mat = new StandardMaterial(`mat.${name}`, this.scene);
      mat.diffuseColor = hex(colorHex);
      mat.specularColor = new Color3(specular, specular, specular);
      this.staticMats.set(name, mat);
    }
    return mat;
  }

  private createVisualMat(
    name: string,
    colorHex: string,
    emissiveHex?: string,
    emissiveStrength = 0,
  ): StandardMaterial {
    const mat = new StandardMaterial(`vmat.${name}`, this.scene);
    mat.diffuseColor = hex(colorHex);
    mat.specularColor = new Color3(0.08, 0.08, 0.08);
    if (emissiveHex && emissiveStrength > 0) {
      mat.emissiveColor = hex(emissiveHex).scale(emissiveStrength);
    }
    this.dynamicVisualMaterials.push(mat);
    return mat;
  }

  private buildStaticWorld(): void {
    // 1. Ground 64 x 64 m
    this.groundMesh = MeshBuilder.CreateGround(
      'world.ground',
      { width: MAP_CATALOG.worldSizeMeters, height: MAP_CATALOG.worldSizeMeters, subdivisions: 1 },
      this.scene,
    );
    this.groundMesh.receiveShadows = true;
    this.groundMesh.material = this.getOrCreateStaticMat('ground', '#6e8e62', 0.02);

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

    // 4. 24 initial plot footprints + 24 subtle expandable slots (48 total)
    const { origin, columns, initialRows, expandableRows, spacingX, spacingZ } =
      MAP_CATALOG.plotGrid;
    const totalRows = initialRows + expandableRows;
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

    // 5. Perimeter fences rendered via Thin Instances (1 draw call for entire border)
    const fenceRecipes = buildPerimeterFenceRecipes();
    this.fenceMesh = MeshBuilder.CreateBox(
      'world.fence.posts',
      { width: 3.4, height: 1.15, depth: 0.24 },
      this.scene,
    );
    this.fenceMesh.material = this.getOrCreateStaticMat('wood', '#7e5a3b', 0.04);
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
      root.position.set(anchor.position.x, anchor.position.y, anchor.position.z);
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
      node.visualChild.dispose(false, true);
      node.visualChild = null;
    }
  }

  private clearDynamicVisualMaterials(): void {
    for (const mat of this.dynamicVisualMaterials) {
      mat.dispose();
    }
    this.dynamicVisualMaterials.length = 0;
  }

  private registerShadowCaster(mesh: Mesh): void {
    if (this.shadowGenerator) {
      this.shadowGenerator.addShadowCaster(mesh);
    }
  }

  private buildHouseVariant(parent: TransformNode, realityId: RealityId): void {
    const def = this.registry.get(realityId);
    const wallMat = this.createVisualMat(`home.wall.${realityId}`, def.palette.wall);
    const roofMat = this.createVisualMat(
      `home.roof.${realityId}`,
      def.palette.roof,
      def.palette.roof,
      realityId === 'prism' ? 0.14 : 0,
    );
    const accentMat = this.createVisualMat(
      `home.accent.${realityId}`,
      def.palette.accent,
      def.palette.accent,
      realityId === 'normal' ? 0.05 : 0.35,
    );

    if (realityId === 'normal') {
      // Cozy farmhouse volume
      const body = MeshBuilder.CreateBox('home.body', { width: 6.4, height: 3.1, depth: 5.2 }, this.scene);
      body.position.y = 1.55;
      body.material = wallMat;
      body.parent = parent;
      this.registerShadowCaster(body);

      const roof = MeshBuilder.CreateCylinder(
        'home.roof',
        { diameter: 7.8, height: 2.5, tessellation: 4 },
        this.scene,
      );
      roof.position.y = 4.3;
      roof.rotation.y = Math.PI / 4;
      roof.scaling.set(1.08, 1, 0.9);
      roof.material = roofMat;
      roof.parent = parent;
      this.registerShadowCaster(roof);

      const door = MeshBuilder.CreateBox('home.door', { width: 1.2, height: 2.0, depth: 0.16 }, this.scene);
      door.position.set(0, 1.0, -2.62);
      door.material = this.createVisualMat('home.door', def.palette.wood);
      door.parent = parent;

      const chimney = MeshBuilder.CreateBox('home.chimney', { width: 0.8, height: 2.2, depth: 0.8 }, this.scene);
      chimney.position.set(1.9, 4.3, 0.9);
      chimney.material = this.createVisualMat('home.chimney', '#8d6e63');
      chimney.parent = parent;
    } else if (realityId === 'auralithe') {
      // Pocket castle silhouette around the exact same 7.5 x 6.5m footprint
      const keep = MeshBuilder.CreateBox('castle.keep', { width: 5.4, height: 3.8, depth: 4.6 }, this.scene);
      keep.position.y = 1.9;
      keep.material = wallMat;
      keep.parent = parent;
      this.registerShadowCaster(keep);

      const spire = MeshBuilder.CreateCylinder(
        'castle.spire',
        { diameterTop: 0, diameterBottom: 3.6, height: 3.6, tessellation: 8 },
        this.scene,
      );
      spire.position.y = 5.5;
      spire.material = roofMat;
      spire.parent = parent;
      this.registerShadowCaster(spire);

      const turretOffsets = [
        [-2.5, -2.0],
        [2.5, -2.0],
        [-2.5, 2.0],
        [2.5, 2.0],
      ];
      turretOffsets.forEach(([x, z], idx) => {
        const tower = MeshBuilder.CreateCylinder(
          `castle.turret.${idx}`,
          { diameter: 1.65, height: 4.8, tessellation: 10 },
          this.scene,
        );
        tower.position.set(x, 2.4, z);
        tower.material = wallMat;
        tower.parent = parent;
        this.registerShadowCaster(tower);

        const cap = MeshBuilder.CreateCylinder(
          `castle.cap.${idx}`,
          { diameterTop: 0, diameterBottom: 2.1, height: 2.1, tessellation: 10 },
          this.scene,
        );
        cap.position.set(x, 5.85, z);
        cap.material = roofMat;
        cap.parent = parent;
        this.registerShadowCaster(cap);
      });

      const crystal = MeshBuilder.CreatePolyhedron(
        'castle.crystal',
        { type: 1, size: 0.55 },
        this.scene,
      );
      crystal.position.set(0, 7.6, 0);
      crystal.material = accentMat;
      crystal.parent = parent;
      crystal.metadata = { bob: true, baseY: 7.6, speed: 1.8 };
    } else {
      // Prism undulating palace silhouette
      const base = MeshBuilder.CreateCylinder(
        'prism.base',
        { diameterTop: 6.4, diameterBottom: 5.6, height: 2.6, tessellation: 12 },
        this.scene,
      );
      base.position.y = 1.3;
      base.material = wallMat;
      base.parent = parent;
      this.registerShadowCaster(base);

      const mid = MeshBuilder.CreateTorus(
        'prism.ring',
        { diameter: 5.6, thickness: 0.75, tessellation: 20 },
        this.scene,
      );
      mid.position.y = 3.1;
      mid.rotation.x = Math.PI / 2;
      mid.material = this.createVisualMat('prism.cyan', def.palette.foliage, def.palette.foliage, 0.25);
      mid.parent = parent;
      mid.metadata = { spin: true, speed: 0.45 };

      const dome = MeshBuilder.CreateSphere(
        'prism.dome',
        { diameter: 4.8, segments: 12 },
        this.scene,
      );
      dome.position.y = 4.2;
      dome.scaling.set(1.1, 0.72, 1.0);
      dome.material = roofMat;
      dome.parent = parent;
      this.registerShadowCaster(dome);

      const orb = MeshBuilder.CreatePolyhedron(
        'prism.orb',
        { type: 2, size: 0.75 },
        this.scene,
      );
      orb.position.set(0, 6.7, 0);
      orb.material = accentMat;
      orb.parent = parent;
      orb.metadata = { bob: true, spin: true, baseY: 6.7, speed: 1.4 };
    }
  }

  private buildBarnVariant(parent: TransformNode, realityId: RealityId): void {
    const def = this.registry.get(realityId);
    const wallMat = this.createVisualMat(`barn.wall.${realityId}`, def.palette.wall);
    const roofMat = this.createVisualMat(`barn.roof.${realityId}`, def.palette.roof);

    if (realityId === 'prism') {
      const plinth = MeshBuilder.CreateBox('barn.plinth', { width: 7.4, height: 1.1, depth: 5.6 }, this.scene);
      plinth.position.y = 0.55;
      plinth.material = this.createVisualMat('barn.plinth', def.palette.wood);
      plinth.parent = parent;

      const floating = MeshBuilder.CreateBox('barn.floating', { width: 6.8, height: 3.1, depth: 5.0 }, this.scene);
      floating.position.y = 3.5;
      floating.material = wallMat;
      floating.parent = parent;
      floating.metadata = { bob: true, baseY: 3.5, speed: 1.1 };
      this.registerShadowCaster(floating);

      const roof = MeshBuilder.CreateCylinder('barn.roof', { diameter: 7.2, height: 1.6, tessellation: 6 }, this.scene);
      roof.position.y = 5.75;
      roof.material = roofMat;
      roof.parent = parent;
      roof.metadata = { bob: true, baseY: 5.75, speed: 1.1 };
    } else {
      const body = MeshBuilder.CreateBox('barn.body', { width: 7.6, height: 3.6, depth: 5.8 }, this.scene);
      body.position.y = 1.8;
      body.material = wallMat;
      body.parent = parent;
      this.registerShadowCaster(body);

      const roof = MeshBuilder.CreateCylinder(
        'barn.roof',
        { diameter: 8.8, height: 2.6, tessellation: realityId === 'auralithe' ? 8 : 4 },
        this.scene,
      );
      roof.position.y = 4.9;
      roof.rotation.y = Math.PI / 4;
      roof.scaling.set(1.05, 1, 0.85);
      roof.material = roofMat;
      roof.parent = parent;
      this.registerShadowCaster(roof);
    }
  }

  private buildMarketVariant(parent: TransformNode, realityId: RealityId): void {
    const def = this.registry.get(realityId);
    const woodMat = this.createVisualMat(`mkt.wood.${realityId}`, def.palette.wood);
    const awningMat = this.createVisualMat(
      `mkt.awning.${realityId}`,
      realityId === 'normal' ? '#c85a44' : def.palette.accent,
      def.palette.accent,
      realityId === 'normal' ? 0 : 0.16,
    );

    const counter = MeshBuilder.CreateBox('mkt.counter', { width: 5.2, height: 1.1, depth: 2.0 }, this.scene);
    counter.position.y = 0.55;
    counter.material = woodMat;
    counter.parent = parent;
    this.registerShadowCaster(counter);

    const canopy =
      realityId === 'prism'
        ? MeshBuilder.CreateCylinder('mkt.canopy', { diameterTop: 0.4, diameterBottom: 6.4, height: 1.8, tessellation: 6 }, this.scene)
        : MeshBuilder.CreateBox('mkt.canopy', { width: 6.0, height: 0.45, depth: 3.6 }, this.scene);
    canopy.position.y = realityId === 'prism' ? 3.5 : 2.95;
    if (realityId === 'normal') {
      canopy.rotation.x = 0.16;
    }
    canopy.material = awningMat;
    canopy.parent = parent;
    this.registerShadowCaster(canopy);
  }

  private buildTreeVariant(parent: TransformNode, realityId: RealityId, scale: number): void {
    const def = this.registry.get(realityId);
    const trunkMat = this.createVisualMat(`tree.trunk.${realityId}`, def.palette.wood);
    const foliageMat = this.createVisualMat(
      `tree.foliage.${realityId}`,
      def.palette.foliage,
      def.palette.foliage,
      realityId === 'normal' ? 0 : 0.18,
    );

    const trunk = MeshBuilder.CreateCylinder(
      'tree.trunk',
      { diameterTop: 0.55 * scale, diameterBottom: 0.85 * scale, height: 2.6 * scale, tessellation: 7 },
      this.scene,
    );
    trunk.position.y = 1.3 * scale;
    trunk.material = trunkMat;
    trunk.parent = parent;
    this.registerShadowCaster(trunk);

    if (realityId === 'normal') {
      const crown = MeshBuilder.CreateIcoSphere(
        'tree.crown',
        { radius: 1.85 * scale, subdivisions: 1 },
        this.scene,
      );
      crown.position.y = 3.7 * scale;
      crown.material = foliageMat;
      crown.parent = parent;
      this.registerShadowCaster(crown);
    } else if (realityId === 'auralithe') {
      const crown = MeshBuilder.CreateCylinder(
        'tree.crown',
        { diameterTop: 0.3 * scale, diameterBottom: 3.4 * scale, height: 3.6 * scale, tessellation: 7 },
        this.scene,
      );
      crown.position.y = 4.0 * scale;
      crown.material = foliageMat;
      crown.parent = parent;
      this.registerShadowCaster(crown);

      const lantern = MeshBuilder.CreateSphere('tree.lantern', { diameter: 0.55 * scale, segments: 8 }, this.scene);
      lantern.position.set(1.1 * scale, 2.7 * scale, 0.8 * scale);
      lantern.material = this.createVisualMat('tree.lantern', def.palette.accent, def.palette.accent, 0.65);
      lantern.parent = parent;
      lantern.metadata = { bob: true, baseY: 2.7 * scale, speed: 1.5 };
    } else {
      const oct = MeshBuilder.CreatePolyhedron(
        'tree.fractal',
        { type: 1, size: 1.7 * scale },
        this.scene,
      );
      oct.position.y = 4.1 * scale;
      oct.material = foliageMat;
      oct.parent = parent;
      oct.metadata = { spin: true, speed: 0.5 };
      this.registerShadowCaster(oct);
    }
  }

  public applyReality(realityId: RealityId): void {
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
    this.clearDynamicVisualMaterials();

    for (const node of this.entities.values()) {
      this.disposeVisualChild(node);
      const childRoot = new TransformNode(`visual.${node.anchor.id}.${realityId}`, this.scene);
      childRoot.parent = node.root;
      node.visualChild = childRoot;

      switch (node.anchor.logicalId) {
        case 'building.home':
          this.buildHouseVariant(childRoot, realityId);
          break;
        case 'building.barn':
          this.buildBarnVariant(childRoot, realityId);
          break;
        case 'building.market':
          this.buildMarketVariant(childRoot, realityId);
          break;
        case 'tree.oak':
          this.buildTreeVariant(childRoot, realityId, node.anchor.scale);
          break;
        default:
          break;
      }
    }
  }

  public updateAnimations(dtSec: number, reducedMotion: boolean): void {
    if (reducedMotion || this.currentRealityId === 'normal') {
      return;
    }
    this.animationTimeSec += dtSec;

    for (const node of this.entities.values()) {
      if (!node.visualChild) continue;
      for (const child of node.visualChild.getChildMeshes()) {
        const meta = child.metadata as { bob?: boolean; spin?: boolean; baseY?: number; speed?: number } | null;
        if (!meta) continue;
        if (meta.bob && typeof meta.baseY === 'number') {
          child.position.y = meta.baseY + Math.sin(this.animationTimeSec * (meta.speed ?? 1.2)) * 0.16;
        }
        if (meta.spin) {
          child.rotation.y += dtSec * (meta.speed ?? 0.5);
        }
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
    this.entities.clear();
    this.clearDynamicVisualMaterials();
    for (const mat of this.staticMats.values()) {
      mat.dispose();
    }
    this.staticMats.clear();
    this.pathMeshes.length = 0;
    this.plotSlotMeshes.length = 0;
  }
}
