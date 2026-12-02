import { routine } from './plan.js';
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
  const r = customRoutines.find((x) => x.id === code);
  if (r) return { n: r.n, ex: r.ex, own: true };
  const p = routine(code);
  if (p) return { n: p.n, ex: p.ex, own: false };
  return { n: 'Rutina borrada', ex: [], own: true };
}

/* ¿Toca ir más suave hoy? (energía baja o muchas agujetas) */
export const needsLighter = (habit = {}) => (habit.energia != null && habit.energia <= 2) || (habit.agujetas != null && habit.agujetas >= 4);

/* Crea la sesión en curso a partir de una rutina.
   Si hoy vas cansado, quita una serie a cada ejercicio (mínimo 2). */
export function newDraft(code, workouts, customRoutines = [], habit = {}) {
  const lighter = needsLighter(habit);
  const r = routineOf(code, customRoutines);
  const ex = r.ex.map(([n, sets, reps]) => {
    const s = Number(sets) || 3;
    return makeExercise(n, reps, lighter ? Math.max(2, s - 1) : s, workouts);
  });
  return { d: today(), rut: code, rn: r.n, start: Date.now(), ex, nota: '', lighter };
}
