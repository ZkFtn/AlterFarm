import type { Dimensions3, EntityId, LogicalId, Vec3 } from '../core/types';

export interface ChunkCoord {
  cx: number;
  cz: number;
}

export type ChunkId = string;

export interface WorldColliderBox {
  centerOffset: Vec3;
  size: Dimensions3;
}

export interface WorldEntityAnchor {
  id: EntityId;
  logicalId: LogicalId;
  chunkId: ChunkId;
  position: Vec3;
  rotationY: number;
  scale: number;
  footprint: Dimensions3;
  interactablePosition: Vec3 | null;
  collider: WorldColliderBox;
}

export interface FencePostRecipe {
  id: EntityId;
  position: Vec3;
  rotationY: number;
}
