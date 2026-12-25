import { createInitialGameState, type GameState } from '../core';
import { blocked, finishes, type Paint } from '../world/placement';
import { canWalk, clearOfEquipment } from '../world/walk';
import {
  loadWithBackupFallback,
  saveWithBackupRotation,
  type StorageAdapter,
} from './storage';

export function recover(adapter: StorageAdapter) {
  const fallback = () => ({
    state: createInitialGameState(),
    colors: {} as Paint,
  });
  const { state: s } = loadWithBackupFallback(adapter);
  if (!s) return fallback();
  const fresh = createInitialGameState();
  const unit = (v: number) => Number.isFinite(v) && v >= 0 && v <= 1;
  if (
    s.schemaVersion !== fresh.schemaVersion ||
    !Array.isArray(s.buildings) ||
    s.buildings.length !== fresh.buildings.length ||
    s.buildings.some(
      (b, i) =>
        !b?.position ||
        b.id !== fresh.buildings[i].id ||
        b.logicalId !== fresh.buildings[i].logicalId,
    ) ||
    s.plots.length !== fresh.plots.length ||
    s.plots.some(
      (p, i) =>
        p?.id !== fresh.plots[i].id ||
        !p.cell ||
        !unit(p.progress) ||
        !['empty', 'prepared', 'seeded', 'growing', 'mature'].includes(
          p.stage,
        ) ||
        !(
          p.cropId === null ||
          ['corn', 'carrot', 'tomato', 'pumpkin', 'wheat'].includes(p.cropId)
        ),
    ) ||
    s.animals.some(
      (a) =>
        !a?.position ||
        !['chicken', 'cow'].includes(a.type) ||
        !unit(a.productionProgress),
    ) ||
    !Number.isFinite(s.player.position.z) ||
    !Number.isSafeInteger(s.player.coins) ||
    Object.values(s.player.inventory).some(
      (v) => !Number.isSafeInteger(v) || v < 0,
    ) ||
    !canWalk(s.player.position.x, s.player.position.z, s.buildings)
  )
    return fallback();
  const player = s.player.position;
  s.player.position = fresh.player.position;
  if (s.buildings.some((b) => blocked(s, b, b.position, true)))
    return fallback();
  s.player.position = clearOfEquipment(player.x, player.z)
    ? player
    : fresh.player.position;
  s.settings = fresh.settings;
  s.reality = fresh.reality;
  s.clock.paused = false;
  const colors: Paint = {};
  for (const b of s.buildings) {
    const i = Number(s.player.inventory['paint.' + b.id] ?? 0);
    if (finishes[i]) colors[b.id] = i;
    delete s.player.inventory['paint.' + b.id];
  }
  return { state: s, colors };
}
export function persist(
  adapter: StorageAdapter,
  state: GameState,
  colors: Paint,
) {
  const snapshot = structuredClone(state);
  for (const b of state.buildings)
    snapshot.player.inventory['paint.' + b.id] = colors[b.id] ?? 0;
  saveWithBackupRotation(adapter, snapshot);
}
