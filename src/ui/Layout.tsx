import { useState, useLayoutEffect } from 'react';
import { Check, Undo2, X, RotateCw, Minus, Plus } from 'lucide-react';
import type { GameState } from '../core';
import type { Paint } from '../world/placement';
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
  });
  useLayoutEffect(() => {
    view.startLayout(state, colors, update);
    return () => view.stopLayout();
  }, [view, state, colors]);
  return (
    <div className="planner yard arrange">
      <div className="planbar">
        <strong>{info.label || 'Déplacer'}</strong>
        <button title="Zoom avant" onClick={() => view.layout?.zoom(-3)}>
          <Plus />
        </button>
        <button title="Zoom arrière" onClick={() => view.layout?.zoom(3)}>
          <Minus />
        </button>
      </div>
      {info.handle && (
        <button
          className="turn-handle"
          style={{ left: info.handle.x, top: info.handle.y }}
          aria-label="Pivoter de 90°"
          title="Pivoter de 90° (R)"
          onClick={() => view.layout?.rotate()}
          onWheel={(e) => {
            if (e.deltaY) view.layout?.rotate(Math.sign(e.deltaY));
          }}
        >
          <RotateCw size={24} />
        </button>
      )}
      <div className="planbase">
        <div role="status" className={info.issue ? 'denied' : ''}>
          {info.issue ||
            (info.label
              ? 'Clic pour poser · Molette pour tourner · Échap pour relâcher'
              : 'Clique sur un objet ou glisse-le · Glisse le sol pour explorer')}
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
