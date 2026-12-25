import { Engine, type Scene } from '@babylonjs/core';
import type { AssetContainer } from '@babylonjs/core/assetContainer';
import { LoadAssetContainerAsync } from '@babylonjs/core/Loading/sceneLoader';
import '@babylonjs/loaders/glTF';
import type { AssetId, RealityId } from '../core/types';

export interface AssetCacheEntry {
  assetId: AssetId;
  container: AssetContainer;
  refCount: number;
  groups: Set<string>;
}

/**
 * Gestionnaire centralisé des ressources 3D (Section 08).
 * - Charge chaque GLB une seule fois via LoadAssetContainerAsync.
 * - Met en cache les AssetContainers et réutilise des instances.
 * - Suit les références par groupe (chunk / réalité) pour libérer proprement la mémoire.
 * - Supporte l'annulation asynchrone via AbortSignal.
 */
export class AssetManager {
  private readonly scene: Scene;
  private readonly cache = new Map<AssetId, AssetCacheEntry>();
  private readonly inFlight = new Map<AssetId, Promise<AssetContainer>>();

  constructor(scene: Scene) {
    this.scene = scene;
  }

  public getCachedCount(): number {
    return this.cache.size;
  }

  public getRefCount(assetId: AssetId): number {
    return this.cache.get(assetId)?.refCount ?? 0;
  }

  public async acquire(
    assetId: AssetId,
    localUrl: string,
    groupKey: string,
    signal?: AbortSignal,
  ): Promise<AssetContainer> {
    if (signal?.aborted) {
      throw new DOMException('Asset load cancelled', 'AbortError');
    }

    const existing = this.cache.get(assetId);
    if (existing) {
      existing.refCount += 1;
      existing.groups.add(groupKey);
      return existing.container;
    }

    let pending = this.inFlight.get(assetId);
    if (!pending) {
      pending = LoadAssetContainerAsync(localUrl, this.scene);
      this.inFlight.set(assetId, pending);
    }

    try {
      const container = await pending;
      this.inFlight.delete(assetId);

      if (this.scene.isDisposed || signal?.aborted) {
        container.dispose();
        throw new DOMException('Asset load cancelled', 'AbortError');
      }

      const shared = this.cache.get(assetId);
      if (shared) {
        shared.refCount++;
        shared.groups.add(groupKey);
        return shared.container;
      }
      this.cache.set(assetId, {
        assetId,
        container,
        refCount: 1,
        groups: new Set([groupKey]),
      });
      return container;
    } catch (err) {
      this.inFlight.delete(assetId);
      throw err;
    }
  }

  public release(assetId: AssetId, groupKey: string): void {
    const entry = this.cache.get(assetId);
    if (!entry) {
      return;
    }
    entry.groups.delete(groupKey);
    entry.refCount = Math.max(0, entry.refCount - 1);
    if (entry.refCount === 0) {
      entry.container.dispose();
      this.cache.delete(assetId);
    }
  }

  public releaseRealityGroup(realityId: RealityId): void {
    const prefix = `reality:${realityId}`;
    for (const [assetId, entry] of this.cache.entries()) {
      for (const group of Array.from(entry.groups)) {
        if (group.startsWith(prefix)) {
          this.release(assetId, group);
        }
      }
    }
  }

  public disposeAll(): void {
    for (const entry of this.cache.values()) {
      entry.container.dispose();
    }
    this.cache.clear();
    this.inFlight.clear();
  }

  public getEngineVersion(): string {
    return Engine.Version;
  }
}
