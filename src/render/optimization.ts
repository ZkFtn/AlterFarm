import type { GraphicsProfileId } from '../core/types';
import { BUDGETS_CATALOG, type GraphicsProfileConfig } from '../data';

export interface RenderMetricsSnapshot {
  fps: number;
  frameTimeMs: number;
  frameTimeP50Ms: number;
  frameTimeP95Ms: number;
  drawCalls: number;
  activeTriangles: number;
  activeMeshes: number;
  totalVertices: number;
  estimatedJsHeapMb: number | null;
  profile: GraphicsProfileId;
  withinDrawCallBudget: boolean;
  withinTriangleBudget: boolean;
}

/**
 * Calcule les percentiles p50 et p95 sur une fenêtre glissante de temps d'image.
 */
export class FrameTimeWindow {
  private readonly samples: number[] = [];
  private readonly maxSamples: number;

  constructor(maxSamples = 120) {
    this.maxSamples = maxSamples;
  }

  public push(ms: number): void {
    if (!Number.isFinite(ms) || ms <= 0) {
      return;
    }
    this.samples.push(ms);
    if (this.samples.length > this.maxSamples) {
      this.samples.shift();
    }
  }

  public getPercentile(p: number): number {
    if (this.samples.length === 0) {
      return 0;
    }
    const sorted = [...this.samples].sort((a, b) => a - b);
    const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((p / 100) * sorted.length)));
    return sorted[idx] ?? 0;
  }

  public getAverage(): number {
    if (this.samples.length === 0) {
      return 0;
    }
    let sum = 0;
    for (const s of this.samples) {
      sum += s;
    }
    return sum / this.samples.length;
  }

  public clear(): void {
    this.samples.length = 0;
  }
}

export function getGraphicsProfile(profileId: GraphicsProfileId): GraphicsProfileConfig {
  return BUDGETS_CATALOG.profiles[profileId];
}

export function getLodLevelForDistance(distanceMeters: number): 0 | 1 | 2 {
  if (distanceMeters <= BUDGETS_CATALOG.lodDistancesMeters.lod0Max) {
    return 0;
  }
  if (distanceMeters <= BUDGETS_CATALOG.lodDistancesMeters.lod1Max) {
    return 1;
  }
  return 2;
}
