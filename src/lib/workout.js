import { ROUTINES } from '../data/plan.js';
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

/* Crea la sesión en curso a partir de una rutina ('L' = sesión libre) */
export function newDraft(code, workouts) {
  const ex = code === 'L' ? [] : ROUTINES[code].ex.map(([n, sets, reps]) => makeExercise(n, reps, sets, workouts));
  return { d: today(), rut: code, start: Date.now(), ex, nota: '' };
}
