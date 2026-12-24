/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import manifestData from '../public/assets/manifest.json';
import {
  createInitialGameState,
  EventBus,
  type GraphicsProfileId,
  type Locale,
  type RealityId,
} from './core';
import {
  AlterfarmVerificationScene,
  type EngineInfoSnapshot,
  type RenderMetricsSnapshot,
} from './render';
import {
  RealityManager,
  RealityRegistry,
  type RealityManagerSnapshot,
} from './systems';
import { VerificationOverlay, type ManifestEntry } from './ui';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<AlterfarmVerificationScene | null>(null);

  const eventBus = useMemo(() => new EventBus(), []);
  const registry = useMemo(() => new RealityRegistry(), []);
  const realityManager = useMemo(() => new RealityManager(registry, eventBus), [registry, eventBus]);
  const gameStateRef = useRef(createInitialGameState());
  const baselineSnapshot = useMemo(() => {
    const s = gameStateRef.current;
    return { coins: s.player.coins, plotCount: s.plots.length };
  }, []);

  const [locale, setLocale] = useState<Locale>('fr');
  const [activeReality, setActiveReality] = useState<RealityId>('normal');
  const [realitySnapshot, setRealitySnapshot] = useState<RealityManagerSnapshot>(() =>
    realityManager.getSnapshot(gameStateRef.current),
  );
  const [engineInfo, setEngineInfo] = useState<EngineInfoSnapshot | null>(null);
  const [metrics, setMetrics] = useState<RenderMetricsSnapshot | null>(null);
  const [graphicsProfile, setGraphicsProfile] = useState<GraphicsProfileId>('medium');
  const [chunkGridVisible, setChunkGridVisible] = useState(true);
  const [boundsVisible, setBoundsVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [webglError, setWebglError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const registryReport = useMemo(() => registry.validateCoverage(), [registry]);
  const manifestAssets = manifestData.assets as ManifestEntry[];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let instance: AlterfarmVerificationScene | null = null;
    try {
      instance = new AlterfarmVerificationScene(canvas, registry, {
        onEngineReady: (info) => setEngineInfo(info),
        onMetricsUpdate: (next) => setMetrics(next),
        onContextLost: () => setContextLost(true),
        onContextRestored: () => setContextLost(false),
      });
      instance.setReducedMotion(reducedMotion);
      sceneRef.current = instance;
      setWebglError(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'WebGL initialization failed';
      setWebglError(msg);
    }

    return () => {
      instance?.dispose();
      sceneRef.current = null;
    };
    // Reduced motion updates are pushed via dedicated effect below without recreating the engine.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registry]);

  useEffect(() => {
    gameStateRef.current.settings.reducedMotion = reducedMotion;
    sceneRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  const handleRealitySelect = useCallback(
    async (targetId: RealityId) => {
      const state = gameStateRef.current;
      const res = await realityManager.requestSwitch(state, targetId, {
        manualReturn: targetId === 'normal',
        ignoreCooldown: true, // P0 verification mode allows freely inspecting all 3 states
      });
      setRealitySnapshot(realityManager.getSnapshot(state));
      if (res.ok) {
        setActiveReality(state.reality.activeId);
        sceneRef.current?.setReality(state.reality.activeId);
      }
    },
    [realityManager],
  );

  const handleGraphicsProfileChange = useCallback((profile: GraphicsProfileId) => {
    setGraphicsProfile(profile);
    gameStateRef.current.settings.graphicsProfile = profile;
    sceneRef.current?.applyGraphicsProfile(profile);
  }, []);

  const handleChunkGridToggle = useCallback((visible: boolean) => {
    setChunkGridVisible(visible);
    sceneRef.current?.realityRenderer.setChunkGridVisible(visible);
  }, []);

  const handleBoundsToggle = useCallback((visible: boolean) => {
    setBoundsVisible(visible);
    sceneRef.current?.realityRenderer.setBoundsVisible(visible);
  }, []);

  const handleResetCamera = useCallback(() => {
    sceneRef.current?.resetCamera();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (event.key === 'r' || event.key === 'R') {
        handleResetCamera();
      } else if (event.key === '1') {
        void handleRealitySelect('normal');
      } else if (event.key === '2') {
        void handleRealitySelect('auralithe');
      } else if (event.key === '3') {
        void handleRealitySelect('prism');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRealitySelect, handleResetCamera]);

  const currentCoins = gameStateRef.current.player.coins;
  const currentPlotCount = gameStateRef.current.plots.length;
  const invariantsIntact =
    currentCoins === baselineSnapshot.coins && currentPlotCount === baselineSnapshot.plotCount;

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#111518]">
      <canvas
        ref={canvasRef}
        className="block h-full w-full outline-none touch-none"
        aria-label="ALTERFARM 3D Verification Viewport"
      />

      {(webglError || contextLost) && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#111518]/92 p-6">
          <div className="max-w-md rounded-xl border border-white/14 bg-[#181f24] p-6 text-center space-y-2">
            <h1 className="text-base font-semibold text-white">
              {contextLost
                ? locale === 'fr'
                  ? 'Contexte WebGL interrompu'
                  : 'WebGL context lost'
                : locale === 'fr'
                  ? 'WebGL indisponible'
                  : 'WebGL unavailable'}
            </h1>
            <p className="text-xs leading-relaxed text-white/70">
              {webglError ??
                (locale === 'fr'
                  ? 'En attente de restauration du contexte graphique.'
                  : 'Waiting for graphics context restoration.')}
            </p>
          </div>
        </div>
      )}

      <VerificationOverlay
        locale={locale}
        onLocaleChange={(next) => {
          setLocale(next);
          gameStateRef.current.settings.locale = next;
        }}
        activeReality={activeReality}
        onRealitySelect={(id) => void handleRealitySelect(id)}
        realitySnapshot={realitySnapshot}
        engineInfo={engineInfo}
        metrics={metrics}
        graphicsProfile={graphicsProfile}
        onGraphicsProfileChange={handleGraphicsProfileChange}
        chunkGridVisible={chunkGridVisible}
        onChunkGridToggle={handleChunkGridToggle}
        boundsVisible={boundsVisible}
        onBoundsToggle={handleBoundsToggle}
        reducedMotion={reducedMotion}
        onReducedMotionToggle={setReducedMotion}
        onResetCamera={handleResetCamera}
        manifestAssets={manifestAssets}
        registryValid={registryReport.valid}
        switchCount={realitySnapshot.switchCount}
        invariantsIntact={invariantsIntact}
        playerCoins={currentCoins}
        plotCount={currentPlotCount}
      />
    </main>
  );
}
