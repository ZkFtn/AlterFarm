import { useState, useLayoutEffect } from 'react';
import { Check, Undo2, X, RotateCw, Minus, Plus } from 'lucide-react';
import type { GameState } from '../core';
import type { Paint } from '../world/placement';
import { labels } from '../core/equipment';
import { species } from '../core/pasture';
import type { AlterfarmVerificationScene } from '../render';
import type { LayoutStatus } from '../render/layoutMode';
export function Layout({
  view,
  state,
  colors,
  done,
}: {
  view: AlterfarmVerificationScene;
  state: GameState;
  colors: Paint;
  done: () => void;
}) {
  const [info, update] = useState<LayoutStatus>({
    label: '',
    issue: '',
    canUndo: false,
    rotate: false,
  });
  useLayoutEffect(() => {
    view.startLayout(state, colors, update);
    return () => view.stopLayout();
  }, [view, state, colors]);
  const objects = [
    ...['Maison', 'Grange', 'Marché'].map((name, index) => ({
      name,
      kind: 'building' as const,
      index,
    })),
    ...labels.map((name, index) => ({ name, kind: 'fixture' as const, index })),
    ...state.animals
      .map((a, index) => ({
        name: species[a.type][0],
        kind: 'animal' as const,
        index,
        stored: a.stored,
      }))
      .filter((a) => !a.stored),
  ];
  return (
    <div className="planner yard arrange">
      <div className="planbar">
        <select
          aria-label="Objet à déplacer"
          value=""
          onChange={(e) => view.layout?.hold(objects[Number(e.target.value)])}
        >
          <option disabled value="">
            {info.label || 'Déplacer un objet'}
          </option>
          {objects.map((o, i) => (
            <option key={i} value={i}>
              {o.name}
            </option>
          ))}
        </select>
        <button title="Zoom avant" onClick={() => view.layout?.zoom(-3)}>
          <Plus />
        </button>
        <button title="Zoom arrière" onClick={() => view.layout?.zoom(3)}>
          <Minus />
        </button>
        {info.rotate && (
          <button title="Tourner (R)" onClick={() => view.layout?.rotate()}>
            <RotateCw />
          </button>
        )}
      </div>
      <div className="planbase">
        <div role="status" className={info.issue ? 'denied' : ''}>
          {info.issue ||
            (info.label
              ? info.label + ' · Clique pour poser · Échap pour relâcher'
              : 'Glisse un objet pour le déplacer ou le sol pour explorer')}
        </div>
        <div className="planbar">
          <button onClick={done}>
            <X />
            Annuler
          </button>
          <button
            title="Annuler le dernier geste"
            disabled={!info.canUndo && !info.label}
            onClick={() => view.layout?.undo()}
          >
            <Undo2 />
          </button>
          {info.label ? (
            <button
              className="confirm"
              disabled={!!info.issue}
              onClick={() => view.layout?.place()}
            >
              Poser
            </button>
          ) : (
            <button
              className="confirm"
              onClick={() => {
                view.layout?.apply();
                done();
              }}
            >
              <Check />
              Valider
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
