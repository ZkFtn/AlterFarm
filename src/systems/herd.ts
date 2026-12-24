import type { AnimalType, GameState } from '../core';
import { SIMULATION_HZ } from '../core';
import data from '../data/animals.json';
import { nearby } from './farm';
export const prices = { chicken: 15, cow: 35 };
export const pens = {
  chicken: [
    [12, -3.5],
    [14, -5],
    [11, -5],
    [15, -3.5],
  ],
  cow: [
    [15, -12],
    [12, -12],
    [18, -12],
  ],
};
export function stock(s: GameState, type: AnimalType) {
  return s.animals.filter((a) => a.type === type);
}
export function livestock(
  s: GameState,
  type: AnimalType,
  action: 'buy' | 'feed' | 'collect' | 'ration' | 'sell',
) {
  const p = s.player,
    bag = p.inventory,
    group = stock(s, type);
  const def = data.animals.find((d) => d.id === type)!;
  const item = def.productItemId;
  if (
    s.clock.paused ||
    nearby(s) !== (['feed', 'collect'].includes(action) ? 'barn' : 'market')
  )
    return false;
  switch (action) {
    case 'buy': {
      const slot = pens[type][group.length];
      if (!slot || p.coins < prices[type]) return false;
      p.coins -= prices[type];
      s.animals.push({
        id: 'animal.' + type + '.0' + (group.length + 1),
        type,
        position: { x: slot[0], y: 0, z: slot[1] },
        hunger: 1,
        productionProgress: 0,
        readyToCollect: false,
      });
      break;
    }
    case 'feed': {
      const a = group.find((a) => a.hunger && !a.readyToCollect);
      if (!a || !bag['feed.ration']) return false;
      bag['feed.ration']--;
      a.hunger = 0;
      break;
    }
    case 'collect': {
      const a = group.find((a) => a.readyToCollect);
      if (!a) return false;
      a.readyToCollect = false;
      a.productionProgress = 0;
      a.hunger = 1;
      bag[item] = (bag[item] ?? 0) + 1;
      break;
    }
    case 'sell':
      if (!bag[item]) return false;
      bag[item]--;
      p.coins += def.productSellPrice;
      break;
    case 'ration':
      if (p.coins < 2) return false;
      p.coins -= 2;
      bag['feed.ration']++;
      break;
  }
  return true;
}
export function tickHerd(s: GameState) {
  for (const a of s.animals) {
    if (a.hunger || a.readyToCollect) continue;
    const max =
      data.animals.find((d) => d.id === a.type)!.productionDurationSec *
      SIMULATION_HZ;
    a.productionProgress = Math.min(
      1,
      (Math.round(a.productionProgress * max) + 1) / max,
    );
    a.readyToCollect = a.productionProgress === 1;
  }
}
