import animalsJson from './animals.json';
import budgetsJson from './budgets.json';
import cropsJson from './crops.json';
import itemsJson from './items.json';
import mapJson from './map.json';
import realitiesJson from './realities.json';
import type { LocalizedText, LogicalId, RealityId } from '../core/types';

export interface RealityPalette {
  primary: string;
  secondary: string;
  accent: string;
  ground: string;
  path: string;
  soil: string;
  roof: string;
  wall: string;
  wood: string;
  foliage: string;
  skyTop: string;
  skyHorizon: string;
  fog: string;
}

export interface RealityLighting {
  keyColor: string;
  keyIntensity: number;
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  fogDensity: number;
}

export interface RealityPostFx {
  contrast: number;
  exposure: number;
  saturation: number;
  bloomEnabled: boolean;
}

export interface RealityDefinition {
  id: RealityId;
  name: LocalizedText;
  subtitle: LocalizedText;
  palette: RealityPalette;
  lighting: RealityLighting;
  postFx: RealityPostFx;
  weatherLabel: LocalizedText;
  aliases: Record<LogicalId, LocalizedText>;
  variants: Partial<Record<LogicalId, string>>;
}

export interface GraphicsProfileConfig {
  label: LocalizedText;
  targetFps: number;
  maxFrameTimeP95Ms: number;
  maxDrawCalls: number;
  maxVisibleTriangles: number;
  hardwareScalingLevel: number;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  postFxEnabled: boolean;
  particlesEnabled: boolean;
  antialias: boolean;
}

export const CROPS_CATALOG = cropsJson;
export const ANIMALS_CATALOG = animalsJson;
export const ITEMS_CATALOG = itemsJson;
export const MAP_CATALOG = mapJson;
export const BUDGETS_CATALOG = budgetsJson as {
  schemaVersion: number;
  mvpTargets: {
    initialCompressedLoadMb: number;
    assetBankTotalMb: number;
    transitionDurationMinSec: number;
    transitionDurationMaxSec: number;
    maxTransitionStallMs: number;
    maxTextureSizeHero: number;
    maxTextureSizeProp: number;
    maxSingleFileMiB: number;
    activeMemoryCeilingMb: number;
    maxTrianglesPerProp: number;
    maxTrianglesPerBuilding: number;
  };
  lodDistancesMeters: {
    lod0Max: number;
    lod1Max: number;
    lod2Max: number;
  };
  profiles: Record<'low' | 'medium', GraphicsProfileConfig>;
};
export const REALITIES_CATALOG = realitiesJson as {
  schemaVersion: number;
  rules: {
    activeDurationSec: number;
    cooldownDurationSec: number;
    transitionFadeSec: number;
    allowStacking: boolean;
    allowManualReturn: boolean;
    fallbackRealityId: RealityId;
  };
  realities: RealityDefinition[];
};
