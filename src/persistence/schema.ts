import { initialFixtures, equipment } from '../core/equipment';
import { species, reserves, starterFences } from '../core/pasture';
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

  if (candidate.schemaVersion === 1 || candidate.schemaVersion === 2) {
    const player = candidate.player!;
    return validateGameState({
      ...candidate,
      schemaVersion: 3,
      player:
        candidate.schemaVersion === 1
          ? {
              ...player,
              inventory: {
                'seed.wheat': 3,
                'seed.pumpkin': 2,
                ...player.inventory,
              },
            }
          : player,
      animals: [
        ...candidate.animals!,
        ...reserves().filter(
          (r) => !candidate.animals!.some((a) => a?.id === r.id),
        ),
      ],
      fences: starterFences(),
    });
  }
  if (candidate.schemaVersion === 3)
    return validateGameState({
      ...candidate,
      schemaVersion: 4,
      fixtures: initialFixtures(),
    });
  if (candidate.schemaVersion === 4 && Array.isArray(candidate.buildings))
    return validateGameState({
      ...candidate,
      schemaVersion: 5,
      buildings: candidate.buildings.map((b) => ({ ...b, turn: 0 })),
    });
  if (
    !Array.isArray(candidate.buildings) ||
    candidate.buildings.some(
      (b) => !b || !Number.isInteger(b.turn) || b.turn < 0 || b.turn > 3,
    )
  )
    return { ok: false, errors: ['Invalid building orientation'] };
  if (
    !Array.isArray(candidate.fixtures) ||
    candidate.fixtures.length !== equipment.length ||
    candidate.fixtures.some(
      (f) =>
        !f ||
        ![f.x, f.z].every((v) => Number.isFinite(v) && Math.abs(v) <= 28) ||
        !Number.isInteger(f.turn) ||
        f.turn < 0 ||
        f.turn > 3,
    )
  )
    return { ok: false, errors: ['Invalid fixtures'] };
  if (
    !Array.isArray(candidate.fences) ||
    candidate.fences.length > 512 ||
    candidate.fences.some(
      (e) =>
        !e ||
        !Number.isInteger(e.x) ||
        !Number.isInteger(e.z) ||
        Math.max(Math.abs(e.x), Math.abs(e.z)) > 28 ||
        typeof e.vertical !== 'boolean',
    ) ||
    candidate.animals!.some(
      (a) =>
        !a ||
        !Object.hasOwn(species, a.type) ||
        !Number.isFinite(a.position?.x) ||
        !Number.isFinite(a.position?.z) ||
        typeof a.id !== 'string' ||
        (a.turn !== undefined &&
          (!Number.isInteger(a.turn) || a.turn < 0 || a.turn > 3)),
    )
  )
    return { ok: false, errors: ['Invalid pasture'] };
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
