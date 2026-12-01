import { useMemo, useState } from 'react';
import ExerciseFigure from '../../components/ExerciseFigure.jsx';
import { useGuide } from '../../components/Guide.jsx';
import { useStore } from '../../store/StoreContext.jsx';
import { MUSCLES } from '../../data/exercises.js';
import { ROUTINES } from '../../data/plan.js';
import { allExerciseNames, bestExercise, exInfo, isCustom, nf } from '../../lib/training.js';

/* En qué rutinas del plan aparece cada ejercicio */
const inRoutines = (name) =>
  Object.keys(ROUTINES)
    .filter((k) => ROUTINES[k].ex.some((e) => e[0] === name))
    .join(', ');

export default function Library() {
  const { state } = useStore();
  const { open } = useGuide();
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState('');

  const names = allExerciseNames();
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return names.filter((n) => (!q || n.toLowerCase().includes(q)) && (!muscle || exInfo(n).muscles.includes(muscle)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, muscle, names.length]);

  return (
    <>
      <section className="card">
        <h2>Biblioteca de ejercicios</h2>
        <p className="mute small">Toca uno para ver cómo se hace, paso a paso y en movimiento.</p>
        <input type="search" placeholder="Buscar ejercicio" aria-label="Buscar ejercicio" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="chips">
          <button type="button" className={!muscle ? 'on' : ''} onClick={() => setMuscle('')}>
            Todos
          </button>
          {Object.entries(MUSCLES).map(([k, [n]]) => (
            <button key={k} type="button" className={muscle === k ? 'on' : ''} onClick={() => setMuscle(muscle === k ? '' : k)}>
              {n}
            </button>
          ))}
        </div>
      </section>

      <div className="library">
        {list.map((n) => {
          const best = bestExercise(state.workouts, n);
          const info = exInfo(n);
          return (
            <button key={n} type="button" className="ex-card" onClick={() => open(n)}>
              <ExerciseFigure name={n} />
              <span className="ex-text">
                <b>{n}</b>
                <small className="accent">{info.muscles.map((m) => MUSCLES[m]?.[0]).filter(Boolean).join(' · ')}</small>
                <small className="mute">
                  {isCustom(n) ? 'Ejercicio propio' : `Rutina ${inRoutines(n)}`}
                  {best ? ` · mejor ${nf(best.kg)}×${best.r}` : ''}
                </small>
              </span>
            </button>
          );
        })}
        {!list.length && <p className="mute">No hay ejercicios con ese filtro.</p>}
      </div>
    </>
  );
}
