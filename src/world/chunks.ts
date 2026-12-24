import { MAP_CATALOG } from '../data';
import type { ChunkCoord, ChunkId } from './types';

export const WORLD_SIZE_METERS = MAP_CATALOG.worldSizeMeters;
export const CHUNK_SIZE_METERS = MAP_CATALOG.chunkSizeMeters;
export const HALF_WORLD_METERS = WORLD_SIZE_METERS / 2;
export const CHUNKS_PER_AXIS = Math.floor(WORLD_SIZE_METERS / CHUNK_SIZE_METERS);

export function formatChunkId(cx: number, cz: number): ChunkId {
  return `chunk.${cx}.${cz}`;
}

export function worldToChunkCoord(x: number, z: number): ChunkCoord {
  const cx = Math.floor((x + HALF_WORLD_METERS) / CHUNK_SIZE_METERS);
  const cz = Math.floor((z + HALF_WORLD_METERS) / CHUNK_SIZE_METERS);
  return {
    cx: Math.max(0, Math.min(CHUNKS_PER_AXIS - 1, cx)),
    cz: Math.max(0, Math.min(CHUNKS_PER_AXIS - 1, cz)),
  };
}

export function getChunkCenter(cx: number, cz: number): { x: number; z: number } {
  return {
    x: -HALF_WORLD_METERS + (cx + 0.5) * CHUNK_SIZE_METERS,
    z: -HALF_WORLD_METERS + (cz + 0.5) * CHUNK_SIZE_METERS,
  };
}

export function getAllChunkCoords(): ChunkCoord[] {
  const coords: ChunkCoord[] = [];
  for (let cz = 0; cz < CHUNKS_PER_AXIS; cz += 1) {
    for (let cx = 0; cx < CHUNKS_PER_AXIS; cx += 1) {
      coords.push({ cx, cz });
    }
  }
  return coords;
}

/**
 * Calcule les chunks à charger autour d'une position avec marge d'hystérésis
 * (préparé pour le streaming V0.2 décrit en Section 10).
 */
export function getVisibleChunkIds(
  centerX: number,
  centerZ: number,
  radiusChunks = 2,
): ChunkId[] {
  const center = worldToChunkCoord(centerX, centerZ);
  const ids: ChunkId[] = [];
  for (let dz = -radiusChunks; dz <= radiusChunks; dz += 1) {
    for (let dx = -radiusChunks; dx <= radiusChunks; dx += 1) {
      const cx = center.cx + dx;
      const cz = center.cz + dz;
      if (cx >= 0 && cx < CHUNKS_PER_AXIS && cz >= 0 && cz < CHUNKS_PER_AXIS) {
        ids.push(formatChunkId(cx, cz));
      }
    }
  }
  return ids;
}
