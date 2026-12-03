import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import ExerciseFigure from './ExerciseFigure.jsx';
import Icon from './Icon.jsx';
import { MUSCLES } from '../data/exercises.js';
import { allExerciseNames, exInfo } from '../lib/training.js';

const norm = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/**
 * Ventana para elegir un ejercicio: buscador, filtro por músculo
 * y lista con su figura. Sustituye a la lista desplegable del navegador.
 * onPick(nombre) · onClose() · exclude: nombres que ya están en la sesión
 */
export default function ExercisePicker({ onPick, onClose, exclude = [], title = 'Añadir ejercicio' }) {
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState('');
  const input = useRef(null);
  const names = allExerciseNames();

  useEffect(() => {
    input.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.classList.add('no-scroll');
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.classList.remove('no-scroll');
    };
  }, [onClose]);

  const list = useMemo(() => {
    const nq = norm(q.trim());
    return names.filter((n) => (!nq || norm(n).includes(nq)) && (!muscle || exInfo(n).muscles.includes(muscle)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, muscle, names.length]);

  // Se pinta en <body> para quedar centrada en la pantalla (la página tiene animaciones que la desplazarían)
  return createPortal(
    <div className="palette-backdrop picker-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog ex-picker" role="dialog" aria-modal="true" aria-labelledby="picker-title">
        <div className="ex-picker-head">
          <h2 id="picker-title">{title}</h2>
          <button type="button" className="icon-x" aria-label="Cerrar" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="ex-picker-search">
          <Icon name="lupa" size={18} />
          <input ref={input} type="search" placeholder="Buscar ejercicio…" aria-label="Buscar ejercicio" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="chips ex-picker-chips">
          <button type="button" className={!muscle ? 'on' : ''} onClick={() => setMuscle('')}>
            Todos
          </button>
          {Object.entries(MUSCLES).map(([k, [n]]) => (
            <button key={k} type="button" className={muscle === k ? 'on' : ''} onClick={() => setMuscle(muscle === k ? '' : k)}>
              {n}
            </button>
          ))}
        </div>
        <ul className="ex-picker-list">
          {list.map((n) => {
            const info = exInfo(n);
            const used = exclude.includes(n);
            return (
              <li key={n}>
                <button type="button" onClick={() => onPick(n)}>
                  <span className="ex-picker-fig">
                    <ExerciseFigure name={n} />
                  </span>
                  <span className="grow">
                    <b>{n}</b>
                    <small>{info.muscles.map((m) => MUSCLES[m]?.[0] || m).join(' · ') || 'Ejercicio propio'}</small>
                  </span>
                  {used ? <span className="pill">Ya está</span> : <span className="ex-picker-add">+</span>}
                </button>
              </li>
            );
          })}
          {!list.length && <li className="mute ex-picker-empty">No hay ningún ejercicio así. Puedes crearlo en Entreno → Ejercicios → Mis ejercicios.</li>}
        </ul>
      </div>
    </div>,
    document.body
  );
}
