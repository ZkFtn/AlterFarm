import { describe, expect, it } from 'vitest';
import { createInitialGameState, SCHEMA_VERSION } from '../../src/core/state';

describe('createInitialGameState', () => {
  it('matches ALTERFARM V0.1 starter economy values', () => {
    const state = createInitialGameState();
    expect(state.schemaVersion).toBe(SCHEMA_VERSION);
    expect(state.player.coins).toBe(80);
    expect(state.player.inventory['seed.corn']).toBe(6);
    expect(state.player.inventory['seed.carrot']).toBe(4);
    expect(state.player.inventory['seed.tomato']).toBe(2);
    expect(state.player.inventory['feed.ration']).toBe(6);
    expect(state.reality.activeId).toBe('normal');
  });

  it('creates 24 unlocked initial plots and 48 total expandable slots', () => {
    const state = createInitialGameState();
    expect(state.plots).toHaveLength(48);
    expect(state.plots.filter((p) => p.unlocked)).toHaveLength(24);
  });
});
