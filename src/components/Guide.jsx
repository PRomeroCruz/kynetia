import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import ExerciseFigure from './ExerciseFigure.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { MUSCLES } from '../data/exercises.js';
import { formatShort } from '../lib/dates.js';
import { bestExercise, exInfo, lastExercise, mmss, nf } from '../lib/training.js';

/* =========================================================
   Guía de un ejercicio en una ventana (se abre desde cualquier
   pantalla con useGuide().open(nombre))
   ========================================================= */
const GuideContext = createContext({ open: () => {} });
export const useGuide = () => useContext(GuideContext);

export function GuideProvider({ children }) {
  const [name, setName] = useState(null);
  const open = useCallback((n) => setName(n), []);
  return (
    <GuideContext.Provider value={{ open }}>
      {children}
      {name && <GuideSheet name={name} onClose={() => setName(null)} />}
    </GuideContext.Provider>
  );
}

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function GuideSheet({ name, onClose }) {
  const { state } = useStore();
  const [playing, setPlaying] = useState(!prefersReducedMotion());
  const closeRef = useRef(null);
  const info = exInfo(name);
  const best = bestExercise(state.workouts, name);
  const last = lastExercise(state.workouts, name);

  // Cerrar con Escape, bloquear el scroll de fondo y llevar el foco al botón de cerrar
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div className="sheet" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet-in" role="dialog" aria-modal="true" aria-labelledby="guide-title">
        <div className="sheet-head">
          <div>
            <p className="eyebrow">{info.muscles.map((m) => MUSCLES[m]?.[0]).filter(Boolean).join(' · ')}</p>
            <h2 id="guide-title">{name}</h2>
          </div>
          <button ref={closeRef} type="button" className="btn small-btn ghost" onClick={onClose}>
            Cerrar
          </button>
        </div>

        <div className="sheet-grid">
          <div>
            <ExerciseFigure name={name} animated playing={playing} className="figure-lg" />
            <div className="row center">
              {!info.custom && (
                <button type="button" className="btn small-btn" onClick={() => setPlaying((p) => !p)}>
                  {playing ? 'Pausar' : 'Reproducir'}
                </button>
              )}
              <span className="mute small">Descanso recomendado {mmss(info.rest)}</span>
            </div>
          </div>
          <div>
            {info.custom && <p className="note">Ejercicio creado por ti. La figura es orientativa.</p>}
            {info.steps.length > 0 && (
              <>
                <h3>Cómo se hace</h3>
                <ol className="steps">
                  {info.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </>
            )}
            {info.keys.length > 0 && (
              <>
                <h3>Claves</h3>
                <ul className="ticks">
                  {info.keys.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </>
            )}
            {info.errors.length > 0 && (
              <>
                <h3>Errores típicos</h3>
                <ul className="crosses">
                  {info.errors.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>

        <div className="sheet-stats">
          <div>
            <small>Tu mejor serie</small>
            <b>{best ? `${nf(best.kg)} × ${best.r}` : '—'}</b>
          </div>
          <div>
            <small>1RM estimado</small>
            <b>{best ? `${Math.round(best.v)} kg` : '—'}</b>
          </div>
          <div>
            <small>Última vez</small>
            <b>{last ? formatShort(last.d) : '—'}</b>
          </div>
        </div>
      </div>
    </div>
  );
}
