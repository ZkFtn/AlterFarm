import type { GameState } from '../core';
import { prices, capacity, stock, livestock } from '../systems/herd';
import data from '../data/animals.json';
export function HerdPanel({
  state,
  market,
  refresh,
}: {
  state: GameState;
  market: boolean;
  refresh: () => void;
}) {
  const { coins, inventory } = state.player;
  return (
    <>
      <div className="stock">
        <div>Rations · {inventory['feed.ration']}</div>
        {market && (
          <button
            disabled={coins < 2}
            onClick={() => {
              livestock(state, 'chicken', 'ration');
              refresh();
            }}
          >
            Acheter −2
          </button>
        )}
      </div>
      {(['chicken', 'cow'] as const).map((type) => {
        const group = stock(state, type),
          d = data.animals.find((a) => a.id === type)!;
        const placed = group.filter((a) => !a.stored);
        const hungry = placed.filter((a) => a.hunger).length,
          ready = placed.filter((a) => a.readyToCollect).length;
        const active = placed.filter((a) => !a.hunger && !a.readyToCollect);
        const count = inventory[d.productItemId] ?? 0;
        const run = (action: 'buy' | 'sell' | 'feed' | 'collect') => {
          livestock(state, type, action);
          refresh();
        };
        return (
          <div className="stock" key={type}>
            <div>
              <b>
                {type === 'cow' ? 'Vaches' : 'Poules'} · {group.length}/
                {capacity[type]}
              </b>
              {group.length > placed.length && (
                <small>{group.length - placed.length} à placer · Élevage</small>
              )}
              <small>
                {type === 'cow' ? 'Lait' : 'Œufs'} · {count}
              </small>
              {!market && (
                <small>
                  {hungry} à nourrir{' '}
                  {active.length > 0 &&
                    ' · ' +
                      Math.ceil(
                        (1 -
                          Math.max(
                            ...active.map((a) => a.productionProgress),
                          )) *
                          d.productionDurationSec,
                      ) +
                      ' s'}
                </small>
              )}
            </div>
            {market ? (
              <>
                <button
                  disabled={
                    coins < prices[type] || group.length >= capacity[type]
                  }
                  onClick={() => run('buy')}
                >
                  Acheter −{prices[type]}
                </button>
                <button disabled={!count} onClick={() => run('sell')}>
                  Vendre +{d.productSellPrice}
                </button>
              </>
            ) : (
              <>
                <button
                  disabled={!hungry || !inventory['feed.ration']}
                  onClick={() => run('feed')}
                >
                  Nourrir
                </button>
                <button disabled={!ready} onClick={() => run('collect')}>
                  Collecter · {ready}
                </button>
              </>
            )}
          </div>
        );
      })}
    </>
  );
}
