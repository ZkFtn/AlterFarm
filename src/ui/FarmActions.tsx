import { HerdPanel } from './HerdPanel';
import { tickHerd } from '../systems/herd';
import { useState, useEffect, useReducer, type RefObject } from 'react';
import { Grid2X2, Wheat, Warehouse, Store, Coins, X } from 'lucide-react';
import {
  FixedStepClock,
  type GameState,
  type CropId,
  type LogicalId,
} from '../core';
import {
  crop,
  crops,
  nearby,
  tend,
  tickFarm,
  trade,
  type Stop,
} from '../systems/farm';
import type { RealityRegistry } from '../systems';
import type { AlterfarmVerificationScene } from '../render';

export function FarmActions({
  state,
  scene,
  registry,
  debug,
}: {
  state: GameState;
  scene: RefObject<AlterfarmVerificationScene | null>;
  registry: RealityRegistry;
  debug: boolean;
}) {
  const [brush, setBrush] = useState(false);
  const [seed, setSeed] = useState<CropId>('carrot');
  const [panel, setPanel] = useState<'barn' | 'market' | 'bag' | null>(null);
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const [clock] = useState(() => new FixedStepClock(state.clock.ticks));
  const { player, settings } = state,
    bag = player.inventory;
  const fr = settings.locale === 'fr';
  const name = (logical: LogicalId) =>
    registry.getDisplayName(logical, state.reality.activeId, settings.locale);
  const target = nearby(state);
  const plot = typeof target === 'object' ? target : null;
  const selected = plot?.cropId ?? seed;
  const label = name(`crop.${selected}`);
  const qty = bag[crop(seed).seedItemId] ?? 0;
  useEffect(() => {
    let previous = performance.now(),
      last = '';
    const pause = () => {
      previous = performance.now();
      state.clock.paused = document.hidden || debug;
      clock.setPaused(state.clock.paused);
    };
    pause();
    document.addEventListener('visibilitychange', pause);
    const timer = setInterval(() => {
      const now = performance.now();
      clock.advance((now - previous) / 1000, () => {
        tickFarm(state);
        tickHerd(state);
      });
      previous = now;
      const t = nearby(state);
      const key =
        typeof t === 'object'
          ? t.id + t.stage + Math.round(t.progress * 1000)
          : String(t);
      if (last !== key || (t === 'barn' && state.clock.ticks % 10 === 0)) {
        refresh();
        last = key;
      }
    }, 100);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', pause);
    };
  }, [state, clock, debug]);
  useEffect(() => {
    const view = scene.current;
    if (view) view.inMenu = !!panel;
    return () => {
      if (view) view.inMenu = false;
    };
  }, [scene, panel]);
  useEffect(() => {
    scene.current?.setBrush(brush, seed);
  }, [brush, seed, scene, debug]);
  const interact = () => {
    const here = nearby(state);
    if (here === 'barn' || here === 'market') setPanel(here);
    else if (here?.stage === 'prepared' && !qty) setPanel('bag');
    else if (here) {
      tend(state, seed);
      refresh();
    }
  };
  useEffect(() => {
    const view = scene.current;
    if (view) view.onPlot = interact;
    const key = (e: KeyboardEvent) => {
      if (e.repeat || debug || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        if (panel) setPanel(null);
        else setBrush(false);
      } else if (k === 'b') setPanel(panel ? null : 'bag');
      else if (k === 'e') panel ? setPanel(null) : interact();
    };
    window.addEventListener('keydown', key);
    return () => {
      if (view) view.onPlot = undefined;
      window.removeEventListener('keydown', key);
    };
  });
  if (debug) return null;
  function visit(stop: Stop) {
    setBrush(false);
    scene.current?.visit(stop, state);
    setPanel(null);
    refresh();
  }
  const action = plot
    ? {
        empty: fr ? 'Préparer le sol' : 'Till soil',
        prepared: qty
          ? (fr ? 'Semer ' : 'Plant ') + label + ' × ' + qty
          : fr
            ? 'Plus de graines · B'
            : 'No seeds · B',
        seeded: (fr ? 'Arroser ' : 'Water ') + label,
        growing:
          label +
          ' · ' +
          Math.ceil((1 - plot.progress) * crop(selected).wateredDurationSec) +
          ' s',
        mature: (fr ? 'Récolter ' : 'Harvest ') + label,
      }[plot.stage]
    : target === 'barn'
      ? name('building.barn')
      : target === 'market'
        ? name('building.market')
        : null;
  const waiting = plot?.stage === 'growing';
  return (
    <>
      <div className="purse">
        <Coins size={18} />
        {player.coins}
      </div>
      <section className="travel">
        <button onClick={() => visit('field')}>
          <Wheat />
          {fr ? 'Champs' : 'Fields'}
        </button>
        <button onClick={() => visit('barn')}>
          <Warehouse />
          {fr ? 'Grange' : 'Barn'}
        </button>
        <button onClick={() => visit('market')}>
          <Store />
          {fr ? 'Marché' : 'Market'}
        </button>
        <button
          aria-pressed={brush}
          aria-label={fr ? 'Cultiver 2 × 2' : 'Farm 2 × 2'}
          onClick={() => setBrush(!brush)}
        >
          <Grid2X2 />2 × 2
        </button>
      </section>
      {!panel && action && (
        <button
          className="act"
          disabled={waiting}
          onClick={() =>
            plot?.stage === 'prepared' && !qty ? setPanel('bag') : interact()
          }
        >
          {!waiting && <kbd>E</kbd>}
          {action}
        </button>
      )}
      {panel && (
        <div className="veil" onClick={() => setPanel(null)}>
          <section
            role="dialog"
            aria-label={panel}
            className="shop"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close"
              aria-label={fr ? 'Fermer' : 'Close'}
              onClick={() => setPanel(null)}
            >
              <X />
            </button>
            <h2>
              {panel === 'bag'
                ? fr
                  ? 'Sac'
                  : 'Bag'
                : name(
                    panel === 'market' ? 'building.market' : 'building.barn',
                  )}
            </h2>
            <div className="sub">
              {player.coins} {fr ? 'pièces' : 'coins'} ·{' '}
              {panel === 'market'
                ? fr
                  ? 'Prix à l’unité'
                  : 'Unit prices'
                : fr
                  ? 'Choisir les prochaines semences'
                  : 'Select seeds'}
            </div>
            {crops.map((c) => {
              const id = c.id as CropId,
                stock = bag[c.harvestItemId] ?? 0;
              return (
                <div className="stock" key={id}>
                  <div>
                    <b>{name(`crop.${id}`)}</b>
                    <small>
                      {bag[c.seedItemId] ?? 0} {fr ? 'graines' : 'seeds'} ·{' '}
                      {stock} {fr ? 'en stock' : 'in stock'}
                    </small>
                  </div>
                  {panel === 'market' ? (
                    <>
                      <button
                        disabled={player.coins < c.seedCost}
                        onClick={() => {
                          if (trade(state, id, 'buy')) {
                            setSeed(id);
                            refresh();
                          }
                        }}
                      >
                        {fr ? 'Graine' : 'Seed'} −{c.seedCost}
                      </button>
                      <button
                        disabled={!stock}
                        onClick={() => {
                          trade(state, id, 'sell');
                          refresh();
                        }}
                      >
                        {fr ? 'Vendre' : 'Sell'} +{c.sellUnitPrice}
                      </button>
                    </>
                  ) : (
                    <button
                      aria-pressed={seed === id}
                      onClick={() => {
                        setSeed(id);
                        setPanel(null);
                      }}
                    >
                      {seed === id
                        ? fr
                          ? 'Choisi'
                          : 'Selected'
                        : fr
                          ? 'Choisir'
                          : 'Select'}
                    </button>
                  )}
                </div>
              );
            })}
            {panel !== 'bag' && (
              <HerdPanel
                state={state}
                market={panel === 'market'}
                refresh={refresh}
              />
            )}
            {panel === 'barn' && (
              <div className="sub">
                {state.plots.filter((p) => p.stage === 'mature').length}{' '}
                {fr ? 'parcelles mûres' : 'ripe plots'}
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
