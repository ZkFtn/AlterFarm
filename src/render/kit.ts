import {
  PBRMaterial,
  StandardMaterial,
  Color3,
  TransformNode,
  type AssetContainer,
  type Scene,
  type ShadowGenerator,
} from '@babylonjs/core';
import { MAP_CATALOG } from '../data';
import { extraTrees, rails, equipment } from '../world/walk';
import type { AssetManager } from './assetManager';
import type { RealityRenderer } from './realityRenderer';
import type { PlotState } from '../core';

export function cropModel(p: PlotState) {
  const name =
    p.cropId &&
    {
      carrot: 'carotte',
      corn: 'mais',
      pumpkin: 'citrouille',
      wheat: 'ble',
      tomato: '',
    }[p.cropId];
  if (!name || p.stage === 'seeded') return '';
  return (
    name + '-stade-' + (p.stage === 'mature' ? 3 : p.progress >= 0.45 ? 2 : 1)
  );
}

export class FarmKit {
  private models = new Map<string, AssetContainer>();
  private root: TransformNode;
  ready = false;
  constructor(
    private scene: Scene,
    private assets: AssetManager,
    private shadow: ShadowGenerator,
  ) {
    this.root = new TransformNode('kit', scene);
  }
  async load(view: RealityRenderer) {
    const names = [
      'maison',
      'grange',
      'pommier',
      'silo',
      'arrosoir',
      'botte-de-foin',
      'brouette',
      'caisse-recolte',
      'chemin-terre-paves-2m',
      'cloture-poteau',
      'cloture-travee-2m',
      'portail-1_8m',
      'puits',
      'remorque-rouge',
      'parcelle-labouree-2_6m',
      ...['carotte', 'mais', 'ble', 'citrouille'].flatMap((c) =>
        [1, 2, 3].map((i) => c + '-stade-' + i),
      ),
    ];
    await Promise.all(
      names.map(async (n) => {
        const model = await this.assets.acquire(
          'ferme.' + n,
          '/assets/ferme/' + n + '.glb',
          'kit',
        );
        if (this.scene.isDisposed) return;
        // Match the local diffuse lighting and share one material across all instances.
        for (const m of model.meshes) {
          m.receiveShadows = true;
          if (!(m.material instanceof PBRMaterial)) continue;
          const src = m.material;
          const mat = new StandardMaterial('farm.' + n, this.scene);
          mat.diffuseTexture = src.albedoTexture;
          mat.specularColor = Color3.Black();
          mat.backFaceCulling = src.backFaceCulling;
          m.material = mat;
        }
        this.models.set(n, model);
      }),
    );
    if (this.scene.isDisposed) return;
    for (const [x, z, h] of extraTrees)
      if (h <= 6) this.put('pommier', x, z, h / 5);
    for (const [start, end, z] of rails) {
      for (let x = start; x <= end; x += 2) {
        this.put('cloture-poteau', x, z);
        if (x + 2 <= end) {
          if (x === -10 && z === 8) this.put('portail-1_8m', x + 1.9, z);
          else this.put('cloture-travee-2m', x + 1, z);
        }
      }
    }
    for (let x = -11; x < 14; x += 2)
      this.put('chemin-terre-paves-2m', x, 6, 1, this.root, 0.055);
    const g = MAP_CATALOG.plotGrid;
    for (let r = 0; r < g.initialRows; r++)
      for (let c = 0; c < g.columns; c++)
        this.put(
          'parcelle-labouree-2_6m',
          g.origin.x + c * g.spacingX,
          g.origin.z - r * g.spacingZ,
          0.85,
          this.root,
          0.037,
        );
    for (const [name, x, z, k] of equipment) {
      const item = this.put(name, x, z, k);
      if (name === 'brouette') item.rotation.y = 0.9;
    }
    this.ready = true;
    view.installKit(this);
  }
  show(visible: boolean) {
    this.root.setEnabled(visible);
  }
  put(name: string, x: number, z: number, k = 1, parent = this.root, y = 0) {
    const instance = this.models
      .get(name)!
      .instantiateModelsToScene((n) => name + '.' + n, false, {
        doNotInstantiate: false,
      });
    const root = new TransformNode('kit.' + name, this.scene);
    for (const node of instance.rootNodes) node.parent = root;
    root.parent = parent;
    root.position.set(x, y, z);
    root.scaling.setAll(k);
    for (const mesh of root.getChildMeshes()) {
      if (
        !name.includes('stade') &&
        !name.startsWith('parcelle') &&
        !name.startsWith('chemin')
      )
        this.shadow.addShadowCaster(mesh, false);
    }
    return root;
  }
}
