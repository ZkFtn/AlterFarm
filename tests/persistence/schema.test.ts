import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '../../src/core/state';
import {
  loadWithBackupFallback,
  parseAndValidateSaveJson,
  saveWithBackupRotation,
  STORAGE_KEYS,
  type StorageAdapter,
} from '../../src/persistence';

function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    read: (key) => map.get(key) ?? null,
    write: (key, value) => map.set(key, value),
    remove: (key) => {
      map.delete(key);
    },
  };
}

describe('persistence schema and dual-slot backup', () => {
  it('validates a freshly created GameState JSON snapshot', () => {
    const state = createInitialGameState();
    const result = parseAndValidateSaveJson(JSON.stringify(state));
    expect(result.ok).toBe(true);
    expect(result.value?.player.coins).toBe(80);
  });

  it('rejects corrupted JSON and future schema versions', () => {
    expect(parseAndValidateSaveJson('{invalid').ok).toBe(false);
    const future = { ...createInitialGameState(), schemaVersion: 99 };
    expect(parseAndValidateSaveJson(JSON.stringify(future)).ok).toBe(false);
  });

  it('recovers from backup slot when primary save is corrupted', () => {
    const storage = createMemoryStorage();
    const validState = createInitialGameState();
    saveWithBackupRotation(storage, validState);

    const updated = {
      ...validState,
      player: { ...validState.player, coins: 120 },
    };
    saveWithBackupRotation(storage, updated);

    // Corrupt primary slot
    storage.write(STORAGE_KEYS.primary, 'corrupted-data');

    const loaded = loadWithBackupFallback(storage);
    expect(loaded.usedBackup).toBe(true);
    expect(loaded.state?.player.coins).toBe(80);
  });
});

it('migrates the first farm without resetting its balance or replenishing used seeds', () => {
  const old = createInitialGameState();
  old.schemaVersion = 1;
  old.player.coins = 32;
  delete old.player.inventory['seed.wheat'];
  delete old.player.inventory['seed.pumpkin'];
  const migrated = parseAndValidateSaveJson(JSON.stringify(old)).value!;
  expect(migrated.schemaVersion).toBe(5);
  expect(migrated.player.coins).toBe(32);
  expect(migrated.player.inventory['seed.wheat']).toBe(3);
  expect(migrated.player.inventory['seed.pumpkin']).toBe(2);
  migrated.player.inventory['seed.wheat'] = 0;
  expect(
    parseAndValidateSaveJson(JSON.stringify(migrated)).value!.player.inventory[
      'seed.wheat'
    ],
  ).toBe(0);
});

it('migrates v4 buildings without changing the farm and rejects malformed turns', () => {
  const s = createInitialGameState();
  const old = {
    ...s,
    schemaVersion: 4,
    buildings: s.buildings.map((b) => ({ ...b, turn: undefined })),
  };
  expect(parseAndValidateSaveJson(JSON.stringify(old)).value).toEqual(s);
  s.buildings[0].turn = 4;
  expect(parseAndValidateSaveJson(JSON.stringify(s)).ok).toBe(false);
});
