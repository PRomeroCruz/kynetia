import { LEGACY_ROUTINES, ROUTINES } from '../data/plan.js';
import { exInfo, lastExercise, suggest } from './training.js';
import { today } from './dates.js';

/* Prepara un ejercicio para la sesión en curso, con el peso sugerido ya puesto */
export function makeExercise(n, reps, sets, workouts) {
  const info = exInfo(n);
  const sg = suggest(workouts, n, reps);
  const last = lastExercise(workouts, n);
  const kg = sg?.kg ?? last?.sets.at(-1)?.kg ?? null;
  return {
    n,
    reps: reps || '',
    target: reps ? `${sets} × ${reps}` : '',
    sg,
    sets: Array.from({ length: sets || 3 }, () => ({ kg: info.unit === 'kg' ? kg : null, r: null, ok: false }))
  };
}

/* Datos de una rutina: del plan (A-E), propia (id) o libre ('L') */
export function routineOf(code, customRoutines = []) {
  if (code === 'L') return { n: 'Sesión libre', ex: [], own: false };
  if (ROUTINES[code]) return { n: ROUTINES[code].n, ex: ROUTINES[code].ex, own: false };
  if (LEGACY_ROUTINES[code]) return { n: LEGACY_ROUTINES[code].n, ex: [], own: false };
  const r = customRoutines.find((x) => x.id === code);
  return r ? { n: r.n, ex: r.ex, own: true } : { n: 'Rutina borrada', ex: [], own: true };
}

/* Crea la sesión en curso a partir de una rutina */
export function newDraft(code, workouts, customRoutines = []) {
  const ex = routineOf(code, customRoutines).ex.map(([n, sets, reps]) => makeExercise(n, reps, Number(sets) || 3, workouts));
  return { d: today(), rut: code, start: Date.now(), ex, nota: '' };
}
