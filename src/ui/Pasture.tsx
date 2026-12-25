import { useLayoutEffect, useRef, useState } from 'react';
import {
  Check,
  Undo2,
  X,
  RotateCw,
  Fence,
  PawPrint,
  Eraser,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Plus,
  Minus,
} from 'lucide-react';
import type { GameState, Vec3 } from '../core';
import { species, fenceDistance } from '../core/pasture';
import { drawFence, canPlace, collectAt, feedAt } from '../world/paddock';
import type { AlterfarmVerificationScene } from '../render';

export function Pasture({
  state,
  view,
  done,
}: {
  state: GameState;
  view: AlterfarmVerificationScene;
  done: () => void;
}) {
  const [history, setHistory] = useState(() => [structuredClone(state)]);
  const draft = history[history.length - 1];
  const [tool, mode] = useState<'animal' | 'line' | 'remove'>('animal');
  const [start, mark] = useState<Vec3 | null>(null);
  const [id, select] = useState('animal.Horse.01');
  const animal = draft.animals.find((a) => a.id === id) ?? draft.animals[0];
  const [error, fail] = useState('');
  const [camera, pan] = useState({ x: 14, z: -9, h: 12 });
  const change = (next: GameState) => {
    setHistory((h) => [...h.slice(-29), next]);
    mark(null);
    fail('');
  };
  const pick = (p: Vec3) => {
    fail('');
    if (tool === 'line') {
      if (!start) {
        mark(p);
        return;
      }
      const fences = drawFence(draft, start, p);
      mark(null);
      if (!fences) {
        fail('Tracé bloqué ou déjà clôturé. Choisis deux autres points.');
        return;
      }
      change({ ...draft, fences });
      return;
    }
    if (tool === 'remove') {
      const edges = draft.fences.filter(
        (e) => fenceDistance(e, p.x, p.z) > 0.1,
      );
      if (edges.length === draft.fences.length) {
        fail('Clique sur un poteau à retirer.');
        return;
      }
      change({ ...draft, fences: edges });
      return;
    }
    const here = draft.animals.find(
      (a) =>
        !a.stored && Math.hypot(a.position.x - p.x, a.position.z - p.z) < 0.85,
    );
    if (here) {
      select(here.id);
      return;
    }
    if (!canPlace(draft, animal, p)) {
      fail('Emplacement occupé ou trop près d’un obstacle.');
      return;
    }
    change({
      ...draft,
      animals: draft.animals.map((a) =>
        a === animal ? { ...a, position: p, stored: false } : a,
      ),
    });
  };
  const handler = useRef(pick);
  handler.current = pick;
  useLayoutEffect(() => {
    view.startPlan((p) => handler.current(p));
    return () => {
      view.yard = undefined;
      view.stopPlan();
    };
  }, [view]);
  useLayoutEffect(() => {
    view.yard = draft;
    view.plan?.pasture(
      camera.x,
      camera.z,
      camera.h,
      tool === 'animal' && !animal.stored ? animal.position : start,
      tool === 'animal' ? species[animal.type][3] + 0.2 : 0.36,
    );
  });
  const shift = (x: number, z: number, h = 0) =>
    pan((c) => ({
      x: Math.max(-27, Math.min(27, c.x + x)),
      z: Math.max(-27, Math.min(27, c.z + z)),
      h: Math.max(6, Math.min(38, c.h + h)),
    }));
  useLayoutEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (start) mark(null);
        else done();
      }
      if (e.target instanceof HTMLSelectElement) return;
      if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        shift(
          3 * (Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')),
          3 * (Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown')),
        );
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  const editAnimal = (store: boolean) =>
    change({
      ...draft,
      animals: draft.animals.map((a) =>
        a !== animal
          ? a
          : store
            ? { ...a, stored: true }
            : { ...a, turn: ((a.turn ?? 0) + 1) % 4 },
      ),
    });
  const reward =
    animal.type === 'cow'
      ? 'Lait'
      : animal.type === 'chicken'
        ? 'Œuf'
        : '+2 pièces';
  const hint =
    tool === 'line'
      ? start
        ? 'Clique sur le coin opposé ou en ligne droite'
        : 'Clique sur le premier poteau de la clôture'
      : tool === 'remove'
        ? 'Clique sur un poteau pour le retirer et ouvrir un passage'
        : animal.stored
          ? 'Clique sur le terrain pour placer cet animal'
          : 'Clique ailleurs pour déplacer cet animal';
  return (
    <div className="planner yard">
      <div className="planbar">
        {(['animal', 'line', 'remove'] as const).map((t, i) => (
          <button
            key={t}
            aria-pressed={t === tool}
            onClick={() => {
              mode(t);
              mark(null);
              fail('');
            }}
          >
            {[<PawPrint />, <Fence />, <Eraser />][i]}
            {['Animaux', 'Clôture', 'Effacer'][i]}
          </button>
        ))}
      </div>
      {tool === 'animal' && (
        <div className="yard-tools">
          <select
            aria-label="Animal à placer"
            value={animal.id}
            onChange={(e) => {
              select(e.target.value);
              fail('');
              const a = draft.animals.find((a) => a.id === e.target.value)!;
              if (!a.stored)
                pan({ ...camera, x: a.position.x, z: a.position.z });
            }}
          >
            {draft.animals.map((a) => (
              <option key={a.id} value={a.id}>
                {species[a.type][0]}{' '}
                {a.type === 'cow' || a.type === 'chicken'
                  ? Number(a.id.split('.').pop())
                  : ''}{' '}
                ·{' '}
                {a.stored
                  ? 'Réserve'
                  : a.readyToCollect
                    ? 'À collecter'
                    : a.hunger
                      ? 'À nourrir'
                      : 'Placé'}
              </option>
            ))}
          </select>
          {!animal.stored && (
            <>
              <button onClick={() => editAnimal(false)} title="Tourner">
                <RotateCw />
              </button>
              <button onClick={() => editAnimal(true)}>Ranger</button>
              {animal.hunger === 1 && (
                <button
                  className="confirm"
                  disabled={!draft.player.inventory['feed.ration']}
                  onClick={() => {
                    const next = structuredClone(draft);
                    if (feedAt(next, animal.id)) change(next);
                  }}
                >
                  Nourrir · {draft.player.inventory['feed.ration']}
                </button>
              )}
              {animal.readyToCollect && (
                <button
                  className="confirm"
                  onClick={() => {
                    const next = structuredClone(draft);
                    if (collectAt(next, animal.id)) change(next);
                  }}
                >
                  Collecter {reward}
                </button>
              )}
            </>
          )}
        </div>
      )}
      <div className="pan">
        <button title="Nord" onClick={() => shift(0, 6)}>
          <ChevronUp />
        </button>
        <button title="Ouest" onClick={() => shift(-6, 0)}>
          <ChevronLeft />
        </button>
        <button title="Est" onClick={() => shift(6, 0)}>
          <ChevronRight />
        </button>
        <button title="Sud" onClick={() => shift(0, -6)}>
          <ChevronDown />
        </button>
        <button title="Zoom avant" onClick={() => shift(0, 0, -3)}>
          <Plus />
        </button>
        <button title="Zoom arrière" onClick={() => shift(0, 0, 3)}>
          <Minus />
        </button>
      </div>
      <div className="planbase">
        <div role="status" className={error ? 'denied' : ''}>
          {error || hint}
        </div>
        <div className="planbar">
          <button onClick={done}>
            <X />
            Annuler
          </button>
          <button
            title="Annuler le dernier geste"
            disabled={!start && history.length === 1}
            onClick={() => {
              fail('');
              if (start) mark(null);
              else setHistory(history.slice(0, -1));
            }}
          >
            <Undo2 />
          </button>
          <button
            className="confirm"
            onClick={() => {
              state.animals = draft.animals;
              state.fences = draft.fences;
              state.player.coins = draft.player.coins;
              state.player.inventory = draft.player.inventory;
              done();
            }}
          >
            <Check />
            Valider
          </button>
        </div>
      </div>
    </div>
  );
}
