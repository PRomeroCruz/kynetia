import { routine } from './plan.js';
import { exInfo, lastExercise, repRange, suggest } from './training.js';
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

/* ---------- Sesión en curso ---------- */

/* Primera serie sin hacer: { i, j } o null */
export function nextPending(draft) {
  for (let i = 0; i < draft.ex.length; i += 1) {
    const j = draft.ex[i].sets.findIndex((s) => !s.ok);
    if (j >= 0) return { i, j };
  }
  return null;
}

export const draftCounts = (draft) => ({
  total: draft.ex.reduce((a, x) => a + x.sets.length, 0),
  done: draft.ex.reduce((a, x) => a + x.sets.filter((s) => s.ok).length, 0)
});

const fmtKg = (kg) => (kg == null ? '' : `${String(kg).replace('.', ',')} kg × `);

/* Texto de la siguiente serie: «Press militar · serie 2 · 25 kg × 10» */
export function nextText(draft) {
  const p = nextPending(draft);
  if (!p) return '';
  const x = draft.ex[p.i];
  const s = x.sets[p.j];
  const range = repRange(x.reps);
  const reps = s.r ?? range?.[1];
  return `${x.n} · serie ${p.j + 1}${reps ? ` · ${fmtKg(exInfo(x.n).unit === 'kg' ? s.kg : null)}${reps}` : ''}`;
}

/**
 * Marca (o desmarca) una serie. Devuelve la sesión nueva con el descanso
 * puesto si se acaba de completar: rest = { end, total, name, token }.
 */
export function toggleSetIn(draft, i, j, now = Date.now()) {
  const d = structuredClone(draft);
  const x = d.ex[i];
  const s = x.sets[j];
  s.ok = !s.ok;
  if (s.ok && !s.r) {
    const range = repRange(x.reps);
    if (range) s.r = range[1];
  }
  if (s.ok) {
    const secs = exInfo(x.n).rest;
    d.rest = { end: now + secs * 1000, total: secs, name: x.n, token: `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}` };
  }
  return d;
}

/* La siguiente serie pendiente, hecha (para el botón de la notificación) */
export function completeNext(draft, now = Date.now()) {
  const p = nextPending(draft);
  return p ? toggleSetIn(draft, p.i, p.j, now) : draft;
}
