import type { GameState } from '../core/types';
import { parseAndValidateSaveJson } from './schema';

export interface SaveSlotEnvelope {
  savedAtIso: string;
  slot: 'primary' | 'backup';
  state: GameState;
}

export interface StorageAdapter {
  read(key: string): string | null;
  write(key: string, value: string): void;
  remove(key: string): void;
}

export const STORAGE_KEYS = {
  primary: 'alterfarm.save.primary.v1',
  backup: 'alterfarm.save.backup.v1',
  settings: 'alterfarm.settings.v1',
} as const;

/**
 * Contrat de persistance double-slot (primaire + dernier valide).
 * L'implémentation complète IndexedDB + autosave 15 s est planifiée en phase P4.
 */
export function loadWithBackupFallback(adapter: StorageAdapter): {
  state: GameState | null;
  usedBackup: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const primaryRaw = adapter.read(STORAGE_KEYS.primary);
  if (primaryRaw) {
    const primaryResult = parseAndValidateSaveJson(primaryRaw);
    if (primaryResult.ok && primaryResult.value) {
      return { state: primaryResult.value, usedBackup: false, errors: [] };
    }
    errors.push(...primaryResult.errors.map((e) => `primary: ${e}`));
  }

  const backupRaw = adapter.read(STORAGE_KEYS.backup);
  if (backupRaw) {
    const backupResult = parseAndValidateSaveJson(backupRaw);
    if (backupResult.ok && backupResult.value) {
      return { state: backupResult.value, usedBackup: true, errors };
    }
    errors.push(...backupResult.errors.map((e) => `backup: ${e}`));
  }

  return { state: null, usedBackup: false, errors };
}

export function saveWithBackupRotation(adapter: StorageAdapter, state: GameState): void {
  const previousPrimary = adapter.read(STORAGE_KEYS.primary);
  if (previousPrimary) {
    const validatedPrev = parseAndValidateSaveJson(previousPrimary);
    if (validatedPrev.ok) {
      adapter.write(STORAGE_KEYS.backup, previousPrimary);
    }
  }
  adapter.write(STORAGE_KEYS.primary, JSON.stringify(state));
}
