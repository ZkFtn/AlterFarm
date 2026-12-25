import { friends } from './render/companion';
import { Planner } from './ui/Planner';
import { recover, persist } from './persistence/session';
import type { StorageAdapter } from './persistence';
import type { Paint } from './world/placement';
import { FarmActions } from './ui/FarmActions';
import {
  Sprout,
  Hammer,
  PawPrint,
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

const storage: StorageAdapter = {
  read: (key) => localStorage.getItem(key),
  write: (key, v) => localStorage.setItem(key, v),
  remove: (key) => localStorage.removeItem(key),
};
export default function App() {
  const [friend, setFriend] = useState(() => {
    try {
      const i = Number(localStorage.getItem('alterfarm.friend') ?? 0);
      return friends[i] || i === -1 ? i : 0;
    } catch {
      return 0;
    }
  });
  const [friendError, setFriendError] = useState(false);
  const [editing, edit] = useState(false);
  const [saveError, fail] = useState(false);
  const [{ state, colors }] = useState(() => {
    try {
      return recover(storage);
    } catch {
      return { state: createInitialGameState(), colors: {} as Paint };
    }
  });
  useEffect(() => {
    const save = () => {
      try {
        persist(storage, state, colors);
        fail(false);
      } catch {
        fail(true);
      }
    };
    const timer = setInterval(save, 5000);
    window.addEventListener('pagehide', save);
    return () => {
      clearInterval(timer);
      window.removeEventListener('pagehide', save);
    };
  }, [state, colors]);
  const closePlan = () => {
    edit(false);
    try {
      persist(storage, state, colors);
    } catch {
      fail(true);
    }
  };

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<AlterfarmVerificationScene | null>(null);

  const eventBus = useMemo(() => new EventBus(), []);
  const registry = useMemo(() => new RealityRegistry(), []);
  const realityManager = useMemo(
    () => new RealityManager(registry, eventBus),
    [registry, eventBus],
  );
  const gameStateRef = useRef(state);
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
      instance.realityRenderer.arrange(state.buildings, colors);
      instance.applyGraphicsProfile(graphicsProfile);
      instance.setReducedMotion(reducedMotion);
      sceneRef.current = instance;
      void instance.friend.choose(friend).catch(() => {
        if (sceneRef.current === instance) setFriendError(true);
      });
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
      if (editing) return;
      if (event.key === 'Escape') setDebug(false);
      if (event.key.toLowerCase() === 'r') handleResetCamera();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editing, handleResetCamera]);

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
          debug={debug || editing}
        />
      </div>
      {saveError && (
        <div className="warning">Sauvegarde locale indisponible</div>
      )}
      {editing && sceneRef.current && (
        <Planner
          view={sceneRef.current}
          state={state}
          colors={colors}
          done={closePlan}
        />
      )}
      {!debug && !editing && (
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
              <button
                aria-pressed="true"
                onClick={() => {
                  if (sceneRef.current) {
                    void handleRealitySelect('normal');
                    edit(true);
                  }
                }}
              >
                <Hammer size={20} />
                Aménager
              </button>
              <select
                className="friend"
                aria-label="Compagnon"
                value={friend}
                onChange={(e) => {
                  const i = Number(e.target.value);
                  setFriend(i);
                  setFriendError(false);
                  try {
                    localStorage.setItem('alterfarm.friend', String(i));
                  } catch {
                    fail(true);
                  }
                  void sceneRef.current?.friend
                    .choose(i)
                    .catch(() => setFriendError(true));
                }}
              >
                {friends.map(([key, label], i) => (
                  <option key={key} value={i}>
                    {label}
                  </option>
                ))}
                <option value={-1}>Sans compagnon</option>
              </select>
              {friendError && <span>Animal indisponible</span>}
              <button onClick={() => sceneRef.current?.visit('pasture', state)}>
                <PawPrint size={20} />
                Enclos
              </button>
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
