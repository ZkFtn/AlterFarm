import type { AssetId, Locale, LogicalId, RealityId } from '../core/types';
import { REALITIES_CATALOG, type RealityDefinition } from '../data';

const ALL_LOGICAL_IDS: readonly LogicalId[] = [
  'crop.corn',
  'crop.carrot',
  'crop.tomato',
  'crop.wheat',
  'crop.pumpkin',
  'animal.chicken',
  'animal.cow',
  'building.home',
  'building.barn',
  'building.market',
  'weather.rain',
  'tree.oak',
];

export interface RegistryValidationReport {
  valid: boolean;
  missingAliases: string[];
  missingVariants: string[];
}

/**
 * Registre data-driven des réalités.
 * Associe chaque RealityId à sa palette, son ambiance, ses alias localisés FR/EN
 * et ses identifiants d'assets variantes.
 */
export class RealityRegistry {
  private readonly definitions = new Map<RealityId, RealityDefinition>();
  public readonly fallbackRealityId: RealityId;
  public readonly rules = REALITIES_CATALOG.rules;

  constructor(
    definitions: readonly RealityDefinition[] = REALITIES_CATALOG.realities,
  ) {
    this.fallbackRealityId = REALITIES_CATALOG.rules.fallbackRealityId;
    for (const def of definitions) {
      this.definitions.set(def.id, def);
    }
  }

  public getAll(): RealityDefinition[] {
    return Array.from(this.definitions.values());
  }

  public has(realityId: RealityId): boolean {
    return this.definitions.has(realityId);
  }

  public get(realityId: RealityId): RealityDefinition {
    const found = this.definitions.get(realityId);
    if (found) {
      return found;
    }
    const fallback = this.definitions.get(this.fallbackRealityId);
    if (!fallback) {
      throw new Error(
        `Missing fallback reality definition: ${this.fallbackRealityId}`,
      );
    }
    return fallback;
  }

  public getDisplayName(
    logicalId: LogicalId,
    realityId: RealityId,
    locale: Locale,
  ): string {
    const reality = this.get(realityId);
    const alias = reality.aliases[logicalId];
    if (alias) {
      return alias[locale];
    }
    const fallback = this.get(this.fallbackRealityId).aliases[logicalId];
    return fallback ? fallback[locale] : logicalId;
  }

  public getVariantAssetId(
    logicalId: LogicalId,
    realityId: RealityId,
  ): AssetId | null {
    const reality = this.get(realityId);
    return (
      reality.variants[logicalId] ??
      this.get(this.fallbackRealityId).variants[logicalId] ??
      null
    );
  }

  public getLogicalIds(): readonly LogicalId[] {
    return ALL_LOGICAL_IDS;
  }

  public validateCoverage(): RegistryValidationReport {
    const missingAliases: string[] = [];
    const missingVariants: string[] = [];

    for (const def of this.definitions.values()) {
      for (const logicalId of ALL_LOGICAL_IDS) {
        if (!def.aliases[logicalId]?.fr || !def.aliases[logicalId]?.en) {
          missingAliases.push(`${def.id}:${logicalId}`);
        }
        if (logicalId !== 'weather.rain' && !def.variants[logicalId]) {
          missingVariants.push(`${def.id}:${logicalId}`);
        }
      }
    }

    return {
      valid: missingAliases.length === 0 && missingVariants.length === 0,
      missingAliases,
      missingVariants,
    };
  }
}
