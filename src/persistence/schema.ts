import { SCHEMA_VERSION } from '../core/state';
import type { GameState, RealityId } from '../core/types';

export const MAX_IMPORT_SIZE_BYTES = 1024 * 512; // 512 KiB safety ceiling

const VALID_REALITIES = new Set<RealityId>(['normal', 'auralithe', 'prism']);

export interface ValidationResult<T> {
  ok: boolean;
  value?: T;
  errors: string[];
}

export function validateGameState(raw: unknown): ValidationResult<GameState> {
  const errors: string[] = [];

  if (!raw || typeof raw !== 'object') {
    return { ok: false, errors: ['Save payload must be a JSON object.'] };
  }

  const candidate = raw as Partial<GameState>;

  if (
    typeof candidate.schemaVersion !== 'number' ||
    candidate.schemaVersion < 1
  ) {
    errors.push('Invalid or missing schemaVersion.');
  } else if (candidate.schemaVersion > SCHEMA_VERSION) {
    errors.push(
      `Unsupported future schemaVersion: ${candidate.schemaVersion}.`,
    );
  }

  if (typeof candidate.seed !== 'number' || !Number.isFinite(candidate.seed)) {
    errors.push('Invalid seed.');
  }

  if (!candidate.player || typeof candidate.player !== 'object') {
    errors.push('Missing player object.');
  } else {
    if (
      typeof candidate.player.coins !== 'number' ||
      candidate.player.coins < 0
    ) {
      errors.push('player.coins must be a non-negative number.');
    }
    if (
      !candidate.player.position ||
      typeof candidate.player.position.x !== 'number'
    ) {
      errors.push('Invalid player.position.');
    }
    if (
      !candidate.player.inventory ||
      typeof candidate.player.inventory !== 'object'
    ) {
      errors.push('Invalid player.inventory.');
    }
  }

  if (!Array.isArray(candidate.plots)) {
    errors.push('plots must be an array.');
  }

  if (!Array.isArray(candidate.animals)) {
    errors.push('animals must be an array.');
  }

  if (
    !candidate.clock ||
    typeof candidate.clock.ticks !== 'number' ||
    candidate.clock.ticks < 0
  ) {
    errors.push('Invalid clock.ticks.');
  }

  if (!candidate.reality || !VALID_REALITIES.has(candidate.reality.activeId)) {
    errors.push('Invalid reality.activeId.');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  if (candidate.schemaVersion === 1) {
    const player = candidate.player!;
    return {
      ok: true,
      value: {
        ...candidate,
        schemaVersion: 2,
        player: {
          ...player,
          inventory: {
            'seed.wheat': 3,
            'seed.pumpkin': 2,
            ...player.inventory,
          },
        },
      } as GameState,
      errors: [],
    };
  }
  return { ok: true, value: candidate as GameState, errors: [] };
}

export function parseAndValidateSaveJson(
  jsonText: string,
): ValidationResult<GameState> {
  if (jsonText.length > MAX_IMPORT_SIZE_BYTES) {
    return {
      ok: false,
      errors: [`Save file exceeds ${MAX_IMPORT_SIZE_BYTES} bytes.`],
    };
  }
  try {
    const parsed: unknown = JSON.parse(jsonText);
    return validateGameState(parsed);
  } catch {
    return { ok: false, errors: ['Malformed JSON save data.'] };
  }
}
