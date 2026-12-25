import { useLayoutEffect, useState } from 'react';
import { Check, Undo2, X } from 'lucide-react';
import type { GameState } from '../core';
import { blocked, finishes, type Paint } from '../world/placement';
import type { AlterfarmVerificationScene } from '../render';

export function Planner({
  state,
  view,
  colors,
  done,
}: {
  state: GameState;
  view: AlterfarmVerificationScene;
  colors: Paint;
  done: () => void;
}) {
  const [index, select] = useState(0);
  const [pos, move] = useState(state.buildings[0].position);
  const [paint, color] = useState({ ...colors });
  const b = state.buildings[index],
    reason = blocked(state, b, pos);
  const reset = () => {
    move(b.position);
    color({ ...colors });
  };
  useLayoutEffect(() => {
    view.startPlan(move);
    return () => {
      view.stopPlan();
      view.realityRenderer.arrange(state.buildings, colors);
    };
  }, [state, view, colors]);
  useLayoutEffect(() => {
    view.plan?.preview(state, { ...b, position: pos }, paint, !reason);
  });
  useLayoutEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') done();
      if (!e.key.startsWith('Arrow')) return;
      e.preventDefault();
      move((p) => ({
        x: p.x + Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'),
        z: p.z + Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown'),
        y: 0,
      }));
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [done]);
  return (
    <div className="planner">
      <div className="planbar">
        {state.buildings.map((o, i) => (
          <button
            key={o.id}
            aria-pressed={i === index}
            onClick={() => {
              select(i);
              move(o.position);
              color({ ...colors });
            }}
          >
            {['Maison', 'Grange', 'Marché'][i]}
          </button>
        ))}
      </div>
      <div className="swatches">
        {finishes.slice(0, index === 2 ? 5 : 6).map((v, i) => (
          <button
            key={v}
            style={{
              background:
                v || 'linear-gradient(135deg,#ca5236 50%,#fff1ba 50%)',
            }}
            title={
              ['Origine', 'Sauge', 'Bleu', 'Prune', 'Miel', 'Modèle du kit'][i]
            }
            aria-pressed={(paint[b.id] ?? 0) === i}
            onClick={() => color({ ...paint, [b.id]: i })}
          >
            {i === 5 ? (
              <span style={{ color: '#402d16', fontSize: 11 }}>3D</span>
            ) : null}
          </button>
        ))}
      </div>
      <div className="planbase">
        <div role="status" className={reason ? 'denied' : ''}>
          {reason || 'Choisis une case verte · Flèches pour ajuster'} · {pos.x},{' '}
          {pos.z}
        </div>
        <div className="planbar">
          <button onClick={done}>
            <X />
            Annuler
          </button>
          <button
            title="Revenir à la position et à la couleur actuelles"
            onClick={reset}
          >
            <Undo2 />
          </button>
          <button
            className="confirm"
            disabled={!!reason}
            onClick={() => {
              if (reason) return;
              Object.assign(b.position, pos);
              Object.assign(colors, paint);
              done();
            }}
          >
            <Check />
            Placer
          </button>
        </div>
      </div>
    </div>
  );
}
