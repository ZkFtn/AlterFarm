import { MAP_CATALOG } from '../data';
import { formatChunkId, HALF_WORLD_METERS, worldToChunkCoord } from './chunks';
import type { FencePostRecipe, WorldEntityAnchor } from './types';

/**
 * Construit les ancres physiques fixes de la ferme (indépendantes de la réalité active).
 * Les variantes visuelles sont remplacées en enfants de ces racines fixes.
 */
export function buildFarmAnchors(): WorldEntityAnchor[] {
  const anchors: WorldEntityAnchor[] = [];

  for (const b of MAP_CATALOG.buildings) {
    const chunk = worldToChunkCoord(b.position.x, b.position.z);
    anchors.push({
      id: b.id,
      logicalId: b.logicalId as 'building.home' | 'building.barn' | 'building.market',
      chunkId: formatChunkId(chunk.cx, chunk.cz),
      position: { ...b.position },
      rotationY: b.rotationY,
      scale: 1,
      footprint: { ...b.footprint },
      interactablePosition: {
        x: b.position.x + b.interactableOffset.x,
        y: b.position.y + b.interactableOffset.y,
        z: b.position.z + b.interactableOffset.z,
      },
      collider: {
        centerOffset: { x: 0, y: b.footprint.height / 2, z: 0 },
        size: { ...b.footprint },
      },
    });
  }

  for (const tree of MAP_CATALOG.trees) {
    const chunk = worldToChunkCoord(tree.position.x, tree.position.z);
    const width = 1.6 * tree.scale;
    const height = 5.4 * tree.scale;
    anchors.push({
      id: tree.id,
      logicalId: 'tree.oak',
      chunkId: formatChunkId(chunk.cx, chunk.cz),
      position: { ...tree.position },
      rotationY: 0,
      scale: tree.scale,
      footprint: { width, depth: width, height },
      interactablePosition: null,
      collider: {
        centerOffset: { x: 0, y: height / 2, z: 0 },
        size: { width, depth: width, height },
      },
    });
  }

  return anchors;
}

/**
 * Recettes déterministes de clôture en bordure de carte (rendues en Thin Instances).
 */
export function buildPerimeterFenceRecipes(): FencePostRecipe[] {
  const recipes: FencePostRecipe[] = [];
  const edge = HALF_WORLD_METERS - 2;
  const step = 4;
  let index = 0;

  for (let x = -edge; x <= edge; x += step) {
    // Leave south entrance open around x = 0 for market road clarity.
    if (Math.abs(x) > 4) {
      recipes.push({ id: `fence.s.${index++}`, position: { x, y: 0, z: -edge }, rotationY: 0 });
    }
    recipes.push({ id: `fence.n.${index++}`, position: { x, y: 0, z: edge }, rotationY: 0 });
  }

  for (let z = -edge + step; z <= edge - step; z += step) {
    recipes.push({ id: `fence.w.${index++}`, position: { x: -edge, y: 0, z }, rotationY: Math.PI / 2 });
    recipes.push({ id: `fence.e.${index++}`, position: { x: edge, y: 0, z }, rotationY: Math.PI / 2 });
  }

  return recipes;
}
