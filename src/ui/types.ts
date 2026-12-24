import type { GraphicsProfileId, Locale, RealityId } from '../core/types';
import type { EngineInfoSnapshot } from '../render/engineInfo';
import type { RenderMetricsSnapshot } from '../render/optimization';
import type { RealityManagerSnapshot } from '../systems/realityManager';

export type InspectorTab = 'engine' | 'realities' | 'assets' | 'architecture';

export interface ManifestEntry {
  assetId: string;
  logicalId: string;
  realityId: RealityId | 'shared';
  category: string;
  name: string;
  sourceUrl: string;
  license: string;
  status: 'proposed' | 'acquired' | 'validated' | 'integrated' | 'missing';
  notes: string;
}

export interface VerificationOverlayProps {
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
  activeReality: RealityId;
  onRealitySelect: (realityId: RealityId) => void;
  realitySnapshot: RealityManagerSnapshot;
  engineInfo: EngineInfoSnapshot | null;
  metrics: RenderMetricsSnapshot | null;
  graphicsProfile: GraphicsProfileId;
  onGraphicsProfileChange: (profile: GraphicsProfileId) => void;
  chunkGridVisible: boolean;
  onChunkGridToggle: (visible: boolean) => void;
  boundsVisible: boolean;
  onBoundsToggle: (visible: boolean) => void;
  reducedMotion: boolean;
  onReducedMotionToggle: (reduced: boolean) => void;
  onResetCamera: () => void;
  manifestAssets: readonly ManifestEntry[];
  registryValid: boolean;
  switchCount: number;
  invariantsIntact: boolean;
  playerCoins: number;
  plotCount: number;
}
