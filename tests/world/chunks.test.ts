import { describe, expect, it } from 'vitest';
import {
  buildFarmAnchors,
  CHUNK_SIZE_METERS,
  CHUNKS_PER_AXIS,
  getAllChunkCoords,
  getVisibleChunkIds,
  WORLD_SIZE_METERS,
  worldToChunkCoord,
} from '../../src/world';

describe('world chunks and layout', () => {
  it('divides the 64x64m farm into a 4x4 grid of 16x16m chunks', () => {
    expect(WORLD_SIZE_METERS).toBe(64);
    expect(CHUNK_SIZE_METERS).toBe(16);
    expect(CHUNKS_PER_AXIS).toBe(4);
    expect(getAllChunkCoords()).toHaveLength(16);
  });

  it('clamps out-of-range coordinates safely into valid chunks', () => {
    expect(worldToChunkCoord(-999, -999)).toEqual({ cx: 0, cz: 0 });
    expect(worldToChunkCoord(999, 999)).toEqual({ cx: 3, cz: 3 });
  });

  it('returns visible chunk ids within radius', () => {
    const ids = getVisibleChunkIds(0, 0, 1);
    expect(ids.length).toBeGreaterThanOrEqual(4);
    expect(ids.every((id) => id.startsWith('chunk.'))).toBe(true);
  });

  it('produces deterministic building and tree anchors', () => {
    const anchorsA = buildFarmAnchors();
    const anchorsB = buildFarmAnchors();
    expect(anchorsA).toEqual(anchorsB);
    expect(anchorsA.some((a) => a.logicalId === 'building.home')).toBe(true);
    expect(anchorsA.some((a) => a.logicalId === 'building.barn')).toBe(true);
    expect(anchorsA.some((a) => a.logicalId === 'building.market')).toBe(true);
  });
});
