import { initialFixtures } from './equipment';
import { reserves, starterFences } from './pasture';
import itemsCatalog from '../data/items.json';
import mapCatalog from '../data/map.json';
import type { GameState, PlotState } from './types';

export const SCHEMA_VERSION = 5;

export function createInitialPlots(): PlotState[] {
  const { columns, initialRows, expandableRows } = mapCatalog.plotGrid;
  const totalRows = initialRows + expandableRows;
  const plots: PlotState[] = [];

  for (let row = 0; row < totalRows; row += 1) {
    for (let col = 0; col < columns; col += 1) {
      const index = row * columns + col;
      plots.push({
        id: `plot.${row}.${col}`,
        cell: { col, row },
        unlocked: index < mapCatalog.initialPlotCount,
        cropId: null,
        stage: 'empty',
        watered: false,
        progress: 0,
      });
    }
  }

  return plots;
}

export function createInitialGameState(): GameState {
  return {
    schemaVersion: SCHEMA_VERSION,
    seed: mapCatalog.seed,
    player: {
      position: { x: -9, y: 0, z: 4 },
      coins: itemsCatalog.starterEconomy.coins,
      inventory: { ...itemsCatalog.starterEconomy.starterInventory },
      selectedTool: 'tool.watering_can',
    },
    plots: createInitialPlots(),
    animals: [
      {
        id: 'animal.chicken.01',
        type: 'chicken',
        position: { x: 12, y: 0, z: -3.5 },
        hunger: 1,
        productionProgress: 0,
        readyToCollect: false,
      },
      {
        id: 'animal.cow.01',
        type: 'cow',
        position: { x: 15, y: 0, z: -12 },
        hunger: 1,
        productionProgress: 0,
        readyToCollect: false,
      },
      ...reserves(),
    ],
    fences: starterFences(),
    fixtures: initialFixtures(),
    buildings: mapCatalog.buildings.map((b) => ({
      id: b.id,
      logicalId: b.logicalId as
        'building.home' | 'building.barn' | 'building.market',
      position: { ...b.position },
      level: 1,
      turn: 0,
    })),
    clock: {
      ticks: 0,
      day: 1,
      timeOfDayNormalized: 0.25,
      weather: 'clear',
      paused: false,
    },
    reality: {
      activeId: 'normal',
      endTick: null,
      cooldownUntilTick: null,
    },
    settings: {
      locale: 'fr',
      graphicsProfile: 'medium',
      reducedMotion: false,
      volume: 0.6,
      muted: false,
      textScale: 1,
    },
  };
}
