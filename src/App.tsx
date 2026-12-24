import { FarmActions } from './ui/FarmActions';
import {
  Sprout,
  Sparkles,
  Orbit,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  const realityManager = useMemo(
    () => new RealityManager(registry, eventBus),
    [registry, eventBus],
  );
  const gameStateRef = useRef(createInitialGameState());
  const [invariantsIntact, setInvariantsIntact] = useState(true);
  const [locale, setLocale] = useState<Locale>('fr');
  const [activeReality, setActiveReality] = useState<RealityId>('normal');
  const [realitySnapshot, setRealitySnapshot] =
    useState<RealityManagerSnapshot>(() =>
      realityManager.getSnapshot(gameStateRef.current),
    );
  const [engineInfo, setEngineInfo] = useState<EngineInfoSnapshot | null>(null);
  const [metrics, setMetrics] = useState<RenderMetricsSnapshot | null>(null);
  const [graphicsProfile, setGraphicsProfile] = useState<GraphicsProfileId>(
    () =>
      new URLSearchParams(location.search).get('quality') === 'low'
        ? 'low'
        : 'medium',
  );
  const [debug, setDebug] = useState(false);
  const [chunkGridVisible, setChunkGridVisible] = useState(false);
  const [boundsVisible, setBoundsVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [webglError, setWebglError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const registryReport = useMemo(() => registry.validateCoverage(), [registry]);
  const [manifestAssets, setAssets] = useState<ManifestEntry[]>([]);
  useEffect(() => {
    void fetch('/assets/manifest.json')
      .then((r) => r.json())
      .then((data) => setAssets(data.assets))
      .catch(console.error);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let instance: AlterfarmVerificationScene | null = null;
    try {
      gameStateRef.current.settings.graphicsProfile = graphicsProfile;
      instance = new AlterfarmVerificationScene(
        canvas,
        registry,
        gameStateRef.current,
        {
          onEngineReady: (info) => setEngineInfo(info),
          onMetricsUpdate: (next) => setMetrics(next),
          onContextLost: () => setContextLost(true),
          onContextRestored: () => setContextLost(false),
        },
      );
      instance.applyGraphicsProfile(graphicsProfile);
      instance.setReducedMotion(reducedMotion);
      sceneRef.current = instance;
      setWebglError(null);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'WebGL initialization failed';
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
      const before = state.player.coins,
        plotsBefore = state.plots.length;
      const res = await realityManager.requestSwitch(state, targetId, {
        manualReturn: targetId === 'normal',
        ignoreCooldown: true, // P0 verification mode allows freely inspecting all 3 states
      });
      setRealitySnapshot(realityManager.getSnapshot(state));
      if (res.ok) {
        setInvariantsIntact(
          state.player.coins === before && state.plots.length === plotsBefore,
        );
        setActiveReality(state.reality.activeId);
        sceneRef.current?.setReality(state.reality.activeId);
      }
    },
    [realityManager],
  );

  const handleGraphicsProfileChange = useCallback(
    (profile: GraphicsProfileId) => {
      setGraphicsProfile(profile);
      gameStateRef.current.settings.graphicsProfile = profile;
      sceneRef.current?.applyGraphicsProfile(profile);
    },
    [],
  );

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
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (event.key === 'Escape') setDebug(false);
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
  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#111518]">
      <canvas
        ref={canvasRef}
        data-frame-ms={metrics?.frameTimeMs}
        data-profile={metrics?.profile}
        data-triangles={metrics?.activeTriangles}
        data-position={JSON.stringify(gameStateRef.current.player.position)}
        className="block h-full w-full outline-none touch-none"
        aria-label="AlterFarm • Val des lucioles"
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

      <div className="farm actions" data-world={activeReality}>
        <FarmActions
          state={gameStateRef.current}
          scene={sceneRef}
          registry={registry}
          debug={debug}
        />
      </div>
      {!debug && (
        <div className="farm" data-world={activeReality}>
          <header>
            <Sprout size={30} />
            <div>
              <strong>AlterFarm</strong>
              <small>
                {locale === 'fr' ? 'Val des lucioles' : 'Firefly Valley'}
              </small>
            </div>
          </header>
          <aside>
            <button
              title={locale === 'fr' ? 'Recentrer (R)' : 'Recenter (R)'}
              onClick={handleResetCamera}
            >
              <RotateCcw />
            </button>
            <button
              title={locale === 'fr' ? 'Diagnostic' : 'Diagnostics'}
              onClick={() => setDebug(true)}
            >
              <SlidersHorizontal />
            </button>
          </aside>
          <footer>
            <nav>
              {(['normal', 'auralithe', 'prism'] as const).map((id, i) => {
                const Icon = [Sprout, Sparkles, Orbit][i];
                return (
                  <button
                    key={id}
                    aria-pressed={activeReality === id}
                    onClick={() => void handleRealitySelect(id)}
                  >
                    <Icon size={20} />
                    {id === 'normal'
                      ? locale === 'fr'
                        ? 'Ferme'
                        : 'Farm'
                      : id === 'auralithe'
                        ? 'Auralithe'
                        : 'Prisme'}
                    <kbd>{i + 1}</kbd>
                  </button>
                );
              })}
            </nav>
            <p>
              {locale === 'fr'
                ? 'ZQSD / WASD · Marcher    E · Agir    B · Sac    Molette · Zoom'
                : 'WASD · Walk    E · Interact    B · Bag    Wheel · Zoom'}
            </p>
          </footer>
        </div>
      )}
      {debug && (
        <>
          <button
            style={{
              position: 'absolute',
              zIndex: 99,
              left: '45%',
              bottom: 14,
              background: '#163837',
              padding: 10,
            }}
            onClick={() => setDebug(false)}
          >
            Ferme · Esc
          </button>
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
        </>
      )}
    </main>
  );
}
