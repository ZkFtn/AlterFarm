import { useMemo, useState } from 'react';
import {
  Box,
  Grid,
  Layers,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
} from 'lucide-react';
import { pickLocale, t, type RealityId } from '../core';
import { BUDGETS_CATALOG, REALITIES_CATALOG } from '../data';
import { RealityRegistry } from '../systems';
import type { InspectorTab, VerificationOverlayProps } from './types';

const MODULE_ROWS = [
  { path: 'src/core/', role: { fr: 'GameState, horloge 10 Hz, RNG seedé, événements', en: 'GameState, 10 Hz clock, seeded RNG, events' }, status: 'P0' },
  { path: 'src/systems/', role: { fr: 'RealityRegistry, RealityManager, contrats P2–P4', en: 'RealityRegistry, RealityManager, P2–P4 contracts' }, status: 'P0' },
  { path: 'src/world/', role: { fr: 'Grille 64×64 m, chunks 16×16 m, ancres fixes', en: '64×64m grid, 16×16m chunks, fixed anchors' }, status: 'P0' },
  { path: 'src/render/', role: { fr: 'Babylon.js, AssetManager, RealityRenderer, profils', en: 'Babylon.js, AssetManager, RealityRenderer, profiles' }, status: 'P0' },
  { path: 'src/persistence/', role: { fr: 'Schéma versionné & contrat double-slot', en: 'Versioned schema & dual-slot contract' }, status: 'P0' },
  { path: 'src/data/', role: { fr: 'Catalogues JSON immuables (cultures, réalités, budgets)', en: 'Immutable JSON catalogs (crops, realities, budgets)' }, status: 'P0' },
  { path: 'tools/', role: { fr: 'Validation manifeste & statut E2E', en: 'Manifest validation & E2E status' }, status: 'P0' },
] as const;

const ROADMAP = [
  { id: 'P0', label: { fr: 'Socle technique & moteur', en: 'Studio foundation & engine' }, state: 'active' },
  { id: 'P1', label: { fr: 'Preuve visuelle (ferme 3 états)', en: 'Visual proof (3-state farm)' }, state: 'next' },
  { id: 'P2', label: { fr: 'Cœur simulation agricole', en: 'Farming simulation core' }, state: 'planned' },
  { id: 'P3', label: { fr: 'RealityManager complet', en: 'Full RealityManager' }, state: 'planned' },
  { id: 'P4', label: { fr: 'Élevage, marché, sauvegarde', en: 'Animals, market, save' }, state: 'planned' },
  { id: 'P5', label: { fr: 'Polish, UI, optimisation', en: 'Polish, UI, optimization' }, state: 'planned' },
  { id: 'P6', label: { fr: 'Audit QA alpha', en: 'Alpha QA audit' }, state: 'planned' },
] as const;

const registry = new RealityRegistry();

export function VerificationOverlay({
  locale,
  onLocaleChange,
  activeReality,
  onRealitySelect,
  realitySnapshot,
  engineInfo,
  metrics,
  graphicsProfile,
  onGraphicsProfileChange,
  chunkGridVisible,
  onChunkGridToggle,
  boundsVisible,
  onBoundsToggle,
  reducedMotion,
  onReducedMotionToggle,
  onResetCamera,
  manifestAssets,
  registryValid,
  switchCount,
  invariantsIntact,
  playerCoins,
  plotCount,
}: VerificationOverlayProps) {
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<InspectorTab>('engine');
  const [assetRealityFilter, setAssetRealityFilter] = useState<'all' | RealityId>('all');

  const activeDef = registry.get(activeReality);
  const profileBudget = BUDGETS_CATALOG.profiles[graphicsProfile];

  const statusCounts = useMemo(() => {
    const counts = { proposed: 0, acquired: 0, validated: 0, integrated: 0, missing: 0 };
    for (const a of manifestAssets) {
      counts[a.status] += 1;
    }
    return counts;
  }, [manifestAssets]);

  const filteredAssets = useMemo(() => {
    if (assetRealityFilter === 'all') return manifestAssets;
    return manifestAssets.filter((a) => a.realityId === assetRealityFilter);
  }, [manifestAssets, assetRealityFilter]);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 text-[#eef2f3]">
      {/* Top Bar */}
      <header className="pointer-events-auto flex items-center justify-between gap-6">
        <div className="flex items-center gap-4 rounded-lg border border-white/12 bg-[#0e1317]/75 px-4 py-2.5 backdrop-blur-md">
          <span className="text-sm font-bold tracking-[0.08em] text-white whitespace-nowrap shrink-0">
            ALTERFARM
          </span>
          <span className="h-3.5 w-px bg-white/18" aria-hidden="true" />
          <div className="flex items-center gap-2 text-xs text-white/70 whitespace-nowrap">
            <span>{t('app.phase', locale)}</span>
            <span aria-hidden="true">·</span>
            <span>{t('app.engineCheck', locale)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="flex items-center rounded-lg border border-white/12 bg-[#0e1317]/75 p-0.5 backdrop-blur-md"
            role="group"
            aria-label="Language"
          >
            {(['fr', 'en'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => onLocaleChange(lang)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  locale === lang
                    ? 'bg-white text-[#101518]'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onResetCamera}
            title={t('action.resetCamera', locale)}
            className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#0e1317]/75 px-3 py-2 text-xs font-medium text-white/85 backdrop-blur-md transition-colors hover:bg-[#192228]/85 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t('action.resetCamera', locale)}</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#0e1317]/75 px-3 py-2 text-xs font-medium text-white/90 backdrop-blur-md transition-colors hover:bg-[#192228]/85 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            {drawerOpen ? (
              <PanelRightClose className="h-3.5 w-3.5" />
            ) : (
              <PanelRightOpen className="h-3.5 w-3.5" />
            )}
            <span>{t(drawerOpen ? 'action.hideInspector' : 'action.showInspector', locale)}</span>
          </button>
        </div>
      </header>

      {/* Middle Floating Right Inspector Drawer */}
      <div className="relative flex flex-1 items-start justify-end pt-3 pb-3 min-h-0">
        {drawerOpen && (
          <aside className="pointer-events-auto flex max-h-full w-[332px] max-w-[calc(100vw-2rem)] flex-col rounded-xl border border-white/12 bg-[#0e1317]/82 backdrop-blur-md shadow-2xl overflow-hidden">
            {/* Segmented Tab Bar */}
            <nav
              className="grid grid-cols-4 border-b border-white/10 p-1 gap-1"
              aria-label="Inspector sections"
            >
              {(
                [
                  ['engine', t('tab.engine', locale)],
                  ['realities', t('tab.realities', locale)],
                  ['assets', t('tab.assets', locale)],
                  ['architecture', t('tab.architecture', locale)],
                ] as const
              ).map(([tabId, label]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setActiveTab(tabId)}
                  className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap truncate cursor-pointer ${
                    activeTab === tabId
                      ? 'bg-white/16 text-white'
                      : 'text-white/60 hover:bg-white/6 hover:text-white/90'
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>

            <div className="drawer-scroll flex-1 overflow-y-auto p-4 space-y-5 text-xs">
              {activeTab === 'engine' && (
                <>
                  {/* Engine Version Report */}
                  <section className="space-y-2">
                    <h2 className="text-[11px] font-semibold text-white/55">
                      {locale === 'fr' ? 'Rapport moteur' : 'Engine report'}
                    </h2>
                    <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 gap-x-3 border-t border-white/10 pt-2.5">
                      <dt className="text-white/65">Babylon.js</dt>
                      <dd className="font-mono-data text-white text-right">
                        {engineInfo?.babylonVersion ?? '—'}
                      </dd>
                      <dt className="text-white/65">API</dt>
                      <dd className="font-mono-data text-white text-right">
                        {engineInfo?.webGLVersion ?? '—'}
                      </dd>
                      <dt className="text-white/65">Canvas</dt>
                      <dd className="font-mono-data text-white text-right">
                        {engineInfo ? `${engineInfo.canvasWidth}×${engineInfo.canvasHeight}` : '—'}
                      </dd>
                      <dt className="text-white/65">Scale</dt>
                      <dd className="font-mono-data text-white text-right">
                        {engineInfo ? `${(1 / engineInfo.hardwareScalingLevel).toFixed(2)}×` : '—'}
                      </dd>
                    </dl>
                    {engineInfo?.gpuRenderer && (
                      <p className="text-[11px] leading-relaxed text-white/45 pt-1 break-words">
                        {engineInfo.gpuRenderer}
                      </p>
                    )}
                  </section>

                  {/* Live Measured Metrics */}
                  <section className="space-y-2">
                    <h2 className="text-[11px] font-semibold text-white/55">
                      {locale === 'fr' ? 'Mesures temps réel' : 'Live measurements'}
                    </h2>
                    <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 gap-x-3 border-t border-white/10 pt-2.5">
                      <dt className="text-white/65">FPS</dt>
                      <dd className="font-mono-data text-white text-right">
                        {metrics ? `${metrics.fps}` : '—'}
                      </dd>
                      <dt className="text-white/65">Frame p50 / p95</dt>
                      <dd className="font-mono-data text-white text-right">
                        {metrics ? `${metrics.frameTimeP50Ms} / ${metrics.frameTimeP95Ms} ms` : '—'}
                      </dd>
                      <dt className="text-white/65">Draw calls</dt>
                      <dd className="font-mono-data text-white text-right">
                        {metrics
                          ? `${metrics.drawCalls} / ${profileBudget.maxDrawCalls}`
                          : '—'}
                      </dd>
                      <dt className="text-white/65">
                        {locale === 'fr' ? 'Triangles actifs' : 'Active triangles'}
                      </dt>
                      <dd className="font-mono-data text-white text-right">
                        {metrics
                          ? `${metrics.activeTriangles.toLocaleString(locale)} / ${profileBudget.maxVisibleTriangles.toLocaleString(locale)}`
                          : '—'}
                      </dd>
                      <dt className="text-white/65">
                        {locale === 'fr' ? 'Meshes actifs' : 'Active meshes'}
                      </dt>
                      <dd className="font-mono-data text-white text-right">
                        {metrics ? metrics.activeMeshes : '—'}
                      </dd>
                      {metrics?.estimatedJsHeapMb !== null && metrics?.estimatedJsHeapMb !== undefined && (
                        <>
                          <dt className="text-white/65">JS Heap</dt>
                          <dd className="font-mono-data text-white text-right">
                            {metrics.estimatedJsHeapMb} MB
                          </dd>
                        </>
                      )}
                    </dl>
                  </section>

                  {/* Optimization & Diagnostic Controls */}
                  <section className="space-y-3 border-t border-white/10 pt-3">
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold text-white/55">
                        {t('control.profile', locale)}
                      </span>
                      <div className="grid grid-cols-2 gap-1 rounded-lg bg-white/6 p-0.5">
                        {(['low', 'medium'] as const).map((pid) => (
                          <button
                            key={pid}
                            type="button"
                            onClick={() => onGraphicsProfileChange(pid)}
                            className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                              graphicsProfile === pid
                                ? 'bg-white text-[#101518]'
                                : 'text-white/70 hover:text-white'
                            }`}
                          >
                            {pid === 'low'
                              ? t('control.profileLow', locale)
                              : t('control.profileMedium', locale)}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => onChunkGridToggle(!chunkGridVisible)}
                        className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-white/4 px-3 py-2 text-left transition-colors hover:bg-white/8 cursor-pointer"
                      >
                        <span className="flex items-center gap-2 text-white/85">
                          <Grid className="h-3.5 w-3.5 text-white/55" />
                          {t('control.chunkGrid', locale)}
                        </span>
                        <span className="font-mono-data text-[11px] text-white/70">
                          {chunkGridVisible ? 'ON' : 'OFF'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onBoundsToggle(!boundsVisible)}
                        className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-white/4 px-3 py-2 text-left transition-colors hover:bg-white/8 cursor-pointer"
                      >
                        <span className="flex items-center gap-2 text-white/85">
                          <Box className="h-3.5 w-3.5 text-white/55" />
                          {t('control.bounds', locale)}
                        </span>
                        <span className="font-mono-data text-[11px] text-white/70">
                          {boundsVisible ? 'ON' : 'OFF'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onReducedMotionToggle(!reducedMotion)}
                        className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-white/4 px-3 py-2 text-left transition-colors hover:bg-white/8 cursor-pointer"
                      >
                        <span className="flex items-center gap-2 text-white/85">
                          <Layers className="h-3.5 w-3.5 text-white/55" />
                          {t('control.reducedMotion', locale)}
                        </span>
                        <span className="font-mono-data text-[11px] text-white/70">
                          {reducedMotion ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    </div>
                  </section>
                </>
              )}

              {activeTab === 'realities' && (
                <>
                  <section className="space-y-2">
                    <div className="flex items-baseline justify-between">
                      <h2 className="text-sm font-semibold text-white">
                        {pickLocale(activeDef.name, locale)}
                      </h2>
                      <span className="text-[11px] text-white/55">
                        {pickLocale(activeDef.subtitle, locale)}
                      </span>
                    </div>
                    <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 gap-x-3 border-t border-white/10 pt-2.5 text-[11px]">
                      <dt className="text-white/60">{t('label.transition', locale)}</dt>
                      <dd className="font-mono-data text-white text-right">
                        {t(`label.${realitySnapshot.phase}`, locale)}
                      </dd>
                      <dt className="text-white/60">
                        {locale === 'fr' ? 'Bascules effectuées' : 'Switches completed'}
                      </dt>
                      <dd className="font-mono-data text-white text-right">{switchCount}</dd>
                      <dt className="text-white/60">
                        {locale === 'fr' ? 'Invariants (pièces / parcelles)' : 'Invariants (coins / plots)'}
                      </dt>
                      <dd className="font-mono-data text-white text-right">
                        {playerCoins} · {plotCount} ({invariantsIntact ? 'OK' : 'DIFF'})
                      </dd>
                      <dt className="text-white/60">
                        {locale === 'fr' ? 'Couverture registre' : 'Registry coverage'}
                      </dt>
                      <dd className="font-mono-data text-white text-right">
                        {registryValid ? '3/3 OK' : 'INCOMPLETE'}
                      </dd>
                    </dl>
                  </section>

                  <section className="space-y-2 border-t border-white/10 pt-3">
                    <h3 className="text-[11px] font-semibold text-white/55">
                      {locale === 'fr' ? 'Alias actifs (IDs stables)' : 'Active aliases (stable IDs)'}
                    </h3>
                    <div className="divide-y divide-white/8">
                      {registry.getLogicalIds().map((logicalId) => (
                        <div
                          key={logicalId}
                          className="flex items-center justify-between gap-3 py-1.5"
                        >
                          <span className="font-mono-data text-[10.5px] text-white/45 truncate">
                            {logicalId}
                          </span>
                          <span className="text-xs text-white/90 text-right shrink-0">
                            {registry.getDisplayName(logicalId, activeReality, locale)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                </>
              )}

              {activeTab === 'assets' && (
                <>
                  <section className="space-y-2">
                    <p className="text-[11px] leading-relaxed text-white/60">
                      {t('assets.manifestNote', locale)}
                    </p>
                    <div className="flex flex-wrap gap-x-2 gap-y-1 text-[11px] font-mono-data text-white/75 pt-1">
                      <span>{manifestAssets.length} total</span>
                      <span aria-hidden="true">·</span>
                      <span>{statusCounts.proposed} proposed</span>
                      <span aria-hidden="true">·</span>
                      <span>{statusCounts.missing} missing</span>
                      <span aria-hidden="true">·</span>
                      <span>{statusCounts.integrated} integrated</span>
                    </div>
                  </section>

                  <div className="grid grid-cols-4 gap-1 rounded-lg bg-white/6 p-0.5">
                    {(['all', 'normal', 'auralithe', 'prism'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setAssetRealityFilter(f)}
                        className={`rounded-md py-1 text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                          assetRealityFilter === f
                            ? 'bg-white text-[#101518]'
                            : 'text-white/65 hover:text-white'
                        }`}
                      >
                        {f === 'all' ? t('assets.filterAll', locale) : f}
                      </button>
                    ))}
                  </div>

                  <div className="divide-y divide-white/8">
                    {filteredAssets.length === 0 ? (
                      <p className="py-4 text-white/50">{t('assets.empty', locale)}</p>
                    ) : (
                      filteredAssets.map((asset) => (
                        <div key={asset.assetId} className="py-2 space-y-0.5">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-xs font-medium text-white/90 truncate">
                              {asset.name}
                            </span>
                            <span className="font-mono-data text-[10px] text-white/50 shrink-0">
                              {asset.status}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[10.5px] text-white/45">
                            <span className="font-mono-data truncate">{asset.assetId}</span>
                            <span className="shrink-0">{asset.realityId}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}

              {activeTab === 'architecture' && (
                <>
                  <section className="space-y-2">
                    <h2 className="text-[11px] font-semibold text-white/55">
                      {locale === 'fr' ? 'Modules créés (P0)' : 'Modules created (P0)'}
                    </h2>
                    <div className="divide-y divide-white/8">
                      {MODULE_ROWS.map((row) => (
                        <div key={row.path} className="py-2 space-y-0.5">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-mono-data text-[11px] font-medium text-white/90">
                              {row.path}
                            </span>
                            <span className="font-mono-data text-[10px] text-white/50">
                              {row.status}
                            </span>
                          </div>
                          <p className="text-[11px] text-white/55">{pickLocale(row.role, locale)}</p>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="space-y-2 border-t border-white/10 pt-3">
                    <h2 className="text-[11px] font-semibold text-white/55">
                      {locale === 'fr' ? 'Feuille de route' : 'Roadmap'}
                    </h2>
                    <div className="space-y-1.5">
                      {ROADMAP.map((step) => (
                        <div
                          key={step.id}
                          className={`flex items-baseline justify-between gap-3 ${
                            step.state === 'active' ? 'text-white font-medium' : 'text-white/50'
                          }`}
                        >
                          <span className="font-mono-data text-[11px] shrink-0">{step.id}</span>
                          <span className="flex-1 text-[11px] truncate">
                            {pickLocale(step.label, locale)}
                          </span>
                          <span className="text-[10px] shrink-0">
                            {step.state === 'active'
                              ? locale === 'fr'
                                ? 'en cours'
                                : 'active'
                              : step.state === 'next'
                                ? locale === 'fr'
                                  ? 'suivant'
                                  : 'next'
                                : locale === 'fr'
                                  ? 'prévu'
                                  : 'planned'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                </>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Bottom Controls Row */}
      <footer className="flex flex-wrap items-end justify-between gap-4">
        <div className="pointer-events-auto rounded-lg border border-white/10 bg-[#0e1317]/65 px-3 py-1.5 text-[11px] text-white/65 backdrop-blur-sm space-y-0.5">
          <div>{t('camera.hint', locale)}</div>
          <div className="text-white/45">{t('scene.p0Notice', locale)}</div>
        </div>

        {/* Interactive Reality Switcher (Engine Verification Segmented Control) */}
        <div
          className="pointer-events-auto flex items-center gap-1 rounded-xl border border-white/14 bg-[#0e1317]/80 p-1 backdrop-blur-md shadow-xl"
          role="group"
          aria-label="Reality verification switcher"
        >
          {REALITIES_CATALOG.realities.map((def) => {
            const isSelected = activeReality === def.id;
            return (
              <button
                key={def.id}
                type="button"
                onClick={() => onRealitySelect(def.id)}
                className={`rounded-lg px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-white text-[#101518] shadow-sm'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                {pickLocale(def.name, locale)}
              </button>
            );
          })}
        </div>

        <div className="hidden lg:block w-[220px]" aria-hidden="true" />
      </footer>
    </div>
  );
}
