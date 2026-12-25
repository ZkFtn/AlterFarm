export type EntityId = string;
export type AssetId = string;
export type LogicalId =
  | 'crop.corn'
  | 'crop.carrot'
  | 'crop.wheat'
  | 'crop.pumpkin'
  | 'crop.tomato'
  | 'animal.chicken'
  | 'animal.cow'
  | 'building.home'
  | 'building.barn'
  | 'building.market'
  | 'weather.rain'
  | 'tree.oak';

export type RealityId = 'normal' | 'auralithe' | 'prism';
export type Locale = 'fr' | 'en';
export type WeatherId = 'clear' | 'rain';
export type PlotStage = 'empty' | 'prepared' | 'seeded' | 'growing' | 'mature';
export type CropId = 'corn' | 'carrot' | 'tomato' | 'wheat' | 'pumpkin';
export type AnimalType = 'chicken' | 'cow';
export type GraphicsProfileId = 'low' | 'medium';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Dimensions3 {
  width: number;
  height: number;
  depth: number;
}

export interface LocalizedText {
  fr: string;
  en: string;
}

export interface PlotState {
  id: EntityId;
  cell: { col: number; row: number };
  unlocked: boolean;
  cropId: CropId | null;
  stage: PlotStage;
  watered: boolean;
  progress: number;
}

export interface Fence {
  x: number;
  z: number;
  vertical: boolean;
}
export interface AnimalState {
  stored?: boolean;
  turn?: number;
  id: EntityId;
  type: keyof typeof import('./pasture').species;
  position: Vec3;
  hunger: number;
  productionProgress: number;
  readyToCollect: boolean;
}

export interface BuildingState {
  id: EntityId;
  logicalId: 'building.home' | 'building.barn' | 'building.market';
  position: Vec3;
  level: number;
  turn: number;
}

export interface PlayerState {
  position: Vec3;
  coins: number;
  inventory: Record<string, number>;
  selectedTool: string;
}

export interface ClockState {
  ticks: number;
  day: number;
  timeOfDayNormalized: number;
  weather: WeatherId;
  paused: boolean;
}

export interface RealityState {
  activeId: RealityId;
  endTick: number | null;
  cooldownUntilTick: number | null;
}

export interface PlayerSettings {
  locale: Locale;
  graphicsProfile: GraphicsProfileId;
  reducedMotion: boolean;
  volume: number;
  muted: boolean;
  textScale: number;
}

export interface GameState {
  schemaVersion: number;
  seed: number;
  player: PlayerState;
  plots: PlotState[];
  animals: AnimalState[];
  fences: Fence[];
  fixtures: import('./equipment').Fixture[];
  buildings: BuildingState[];
  clock: ClockState;
  reality: RealityState;
  settings: PlayerSettings;
}

export type GameCommand =
  | { type: 'Plant'; plotId: EntityId; cropId: CropId }
  | { type: 'Water'; plotId: EntityId }
  | { type: 'Harvest'; plotId: EntityId }
  | { type: 'Feed'; animalId: EntityId }
  | { type: 'CollectProduct'; animalId: EntityId }
  | { type: 'Sell'; itemId: string; quantity: number }
  | { type: 'SwitchReality'; realityId: RealityId; manualReturn?: boolean };

export type DomainEvent =
  | { type: 'SimulationTick'; tick: number; dtSec: number }
  | {
      type: 'RealityRequested';
      from: RealityId;
      to: RealityId;
      requestId: number;
    }
  | {
      type: 'RealityChanged';
      from: RealityId;
      to: RealityId;
      requestId: number;
    }
  | {
      type: 'RealityFailed';
      from: RealityId;
      to: RealityId;
      reason: string;
      requestId: number;
    }
  | { type: 'CropPlanted'; plotId: EntityId; cropId: CropId }
  | {
      type: 'CropHarvested';
      plotId: EntityId;
      cropId: CropId;
      quantity: number;
    }
  | { type: 'InventoryChanged'; itemId: string; quantity: number }
  | {
      type: 'SaleCommitted';
      itemId: string;
      quantity: number;
      coinsEarned: number;
    };
