import type { AnimalType, CropId, EntityId, GameState } from '../core/types';

export interface CommandResult {
  ok: boolean;
  reason?: string;
}

/**
 * Contrats d'interfaces pour les phases suivantes (P2 à P4).
 * Volontairement non implémentés en P0 conformément au blueprint.
 */
export interface FarmingSystemContract {
  preparePlot(state: GameState, plotId: EntityId): CommandResult;
  plantCrop(state: GameState, plotId: EntityId, cropId: CropId): CommandResult;
  waterPlot(state: GameState, plotId: EntityId): CommandResult;
  harvestPlot(state: GameState, plotId: EntityId): CommandResult;
  tick(state: GameState, dtSec: number): void;
}

export interface InventorySystemContract {
  getCount(state: GameState, itemId: string): number;
  addItem(state: GameState, itemId: string, quantity: number): CommandResult;
  removeItem(state: GameState, itemId: string, quantity: number): CommandResult;
}

export interface EconomySystemContract {
  buyItem(state: GameState, itemId: string, quantity: number): CommandResult;
  sellItem(state: GameState, itemId: string, quantity: number): CommandResult;
  expandPlots(state: GameState): CommandResult;
}

export interface AnimalSystemContract {
  feedAnimal(state: GameState, animalId: EntityId): CommandResult;
  collectProduct(state: GameState, animalId: EntityId): CommandResult;
  getProductionDurationSec(type: AnimalType): number;
  tick(state: GameState, dtSec: number): void;
}

export interface WeatherSystemContract {
  tick(state: GameState, dtSec: number): void;
}

export interface ProgressionSystemContract {
  getCurrentObjectiveKey(state: GameState): string;
}
