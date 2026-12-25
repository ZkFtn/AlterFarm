import { atDoor } from '../world/placement';
import {
  DAY_DURATION_SEC,
  SIMULATION_HZ,
  type CropId,
  type GameState,
  type PlotState,
  type Vec3,
} from '../core';
import { CROPS_CATALOG, MAP_CATALOG } from '../data';
import { buildFarmAnchors } from '../world';

export const crops = CROPS_CATALOG.crops;
export const crop = (id: CropId) => crops.find((c) => c.id === id)!;
const buildings = buildFarmAnchors();
const entrance = (kind: string) =>
  buildings.find((b) => b.logicalId === kind)!.interactablePosition!;
const grid = MAP_CATALOG.plotGrid;
export function center({ cell }: PlotState) {
  return {
    x: grid.origin.x + cell.col * grid.spacingX,
    z: grid.origin.z - cell.row * grid.spacingZ,
  };
}
export const stops = {
  field: {
    x: grid.origin.x + 2 * grid.spacingX + 0.7,
    z: grid.origin.z + 1.35,
  },
  barn: entrance('building.barn'),
  market: entrance('building.market'),
};
export type Stop = keyof typeof stops;
function distance(p: Vec3, q: { x: number; z: number }) {
  return Math.hypot(p.x - q.x, p.z - q.z);
}
export function nearby(s: GameState) {
  const p = s.player.position;
  if (distance(p, atDoor(s, 'market')) <= 2) return 'market';
  if (distance(p, atDoor(s, 'barn')) <= 2) return 'barn';
  let best: PlotState | undefined,
    range = 2;
  for (const plot of s.plots) {
    if (!plot.unlocked) continue;
    const d = distance(p, center(plot));
    if (d <= range) {
      range = d;
      best = plot;
    }
  }
  return best;
}
export function trade(
  s: GameState,
  id: CropId,
  side: 'buy' | 'sell',
  count = 1,
) {
  if (
    s.clock.paused ||
    nearby(s) !== 'market' ||
    !Number.isSafeInteger(count) ||
    count <= 0
  )
    return false;
  const c = crop(id),
    p = s.player,
    buy = side === 'buy';
  if (!c) return false;
  const item = buy ? c.seedItemId : c.harvestItemId;
  const coins = p.coins + count * (buy ? -c.seedCost : c.sellUnitPrice);
  const stock = (p.inventory[item] ?? 0) + (buy ? count : -count);
  if (![coins, stock].every((n) => Number.isSafeInteger(n) && n >= 0))
    return false;
  p.coins = coins;
  p.inventory[item] = stock;
  return true;
}

export function tend(s: GameState, id: CropId) {
  const plot = nearby(s),
    bag = s.player.inventory;
  if (s.clock.paused || !plot || typeof plot === 'string') return false;
  switch (plot.stage) {
    case 'empty':
      plot.stage = 'prepared';
      break;
    case 'prepared': {
      const seed = crop(id).seedItemId;
      if (!(bag[seed] > 0)) return false;
      bag[seed]--;
      plot.cropId = id;
      plot.stage = 'seeded';
      break;
    }
    case 'seeded':
      plot.watered = true;
      plot.stage = 'growing';
      break;
    case 'growing':
      return false;
    case 'mature': {
      if (!plot.cropId) return false;
      const c = crop(plot.cropId);
      bag[c.harvestItemId] = (bag[c.harvestItemId] ?? 0) + c.yieldAmount;
      Object.assign(plot, {
        stage: 'empty',
        watered: false,
        cropId: null,
        progress: 0,
      });
      break;
    }
  }
  return true;
}
export function tickFarm(s: GameState) {
  if (s.clock.paused) return;
  const clock = s.clock;
  clock.ticks++;
  const days = 0.25 + clock.ticks / (SIMULATION_HZ * DAY_DURATION_SEC);
  clock.day = 1 + Math.floor(days);
  clock.timeOfDayNormalized = days % 1;
  for (const plot of s.plots) {
    if (
      !plot.unlocked ||
      !plot.cropId ||
      !plot.watered ||
      plot.stage !== 'growing'
    )
      continue;
    const duration = crop(plot.cropId).wateredDurationSec * SIMULATION_HZ;
    plot.progress = Math.min(
      1,
      (Math.round(plot.progress * duration) + 1) / duration,
    );
    if (plot.progress === 1) plot.stage = 'mature';
  }
}

// A stroke only repeats the action requested on its first tile.
export function fieldStroke(s: GameState, first: PlotState, seed: CropId) {
  if (!first.unlocked || first.stage === 'growing') return [];
  const limit =
    first.stage === 'prepared'
      ? (s.player.inventory[crop(seed).seedItemId] ?? 0)
      : 4;
  const { row, col } = first.cell;
  return [
    [0, 0],
    [0, 1],
    [1, 1],
    [1, 0],
  ]
    .flatMap(([dr, dc]) => {
      const match = s.plots.find(
        (p) =>
          p.unlocked &&
          p.cell.row === row + dr &&
          p.cell.col === col + dc &&
          p.stage === first.stage,
      );
      return match ? [match] : [];
    })
    .slice(0, limit);
}
