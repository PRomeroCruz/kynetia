import { routine } from './plan.js';
import { bestExercise, e1rm, exInfo, lastExercise, repRange, suggest } from './training.js';
import { today } from './dates.js';

/* Descanso de un ejercicio en segundos: el de la rutina, si no el que guardaste para ese
   ejercicio (restPrefs) y si no el recomendado */
export const restOf = (x, restPrefs = {}) => Number(x?.rest) || Number(restPrefs?.[x?.n]) || exInfo(x?.n).rest;
export const fmtRest = (secs) => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;

/* Prepara un ejercicio para la sesión en curso, con el peso sugerido ya puesto */
export function makeExercise(n, reps, sets, workouts, rest = null) {
  const info = exInfo(n);
  const sg = suggest(workouts, n, reps);
  const last = lastExercise(workouts, n);
  const kg = sg?.kg ?? last?.sets.at(-1)?.kg ?? null;
  return {
    n,
    reps: reps || '',
    target: reps ? `${sets} × ${reps}` : '',
    rest: Number(rest) || null,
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
export function newDraft(code, workouts, customRoutines = [], habit = {}, restPrefs = {}) {
  const lighter = needsLighter(habit);
  const r = routineOf(code, customRoutines);
  const ex = r.ex.map(([n, sets, reps, rest]) => {
    const s = Number(sets) || 3;
    return makeExercise(n, reps, lighter ? Math.max(2, s - 1) : s, workouts, rest || restPrefs?.[n]);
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
    const secs = restOf(x);
    d.rest = { end: now + secs * 1000, total: secs, name: x.n, token: `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}` };
  }
  return d;
}

/* La siguiente serie pendiente, hecha (para el botón de la notificación) */
export function completeNext(draft, now = Date.now()) {
  const p = nextPending(draft);
  return p ? toggleSetIn(draft, p.i, p.j, now) : draft;
}

/**
 * ¿Esta serie es un récord? Compara su 1RM estimado con tu mejor marca
 * guardada y con las series ya hechas hoy de ese ejercicio (para avisar solo
 * cuando de verdad superas lo anterior). Devuelve null si no lo es o si es
 * la primera vez que haces el ejercicio.
 */
export function setRecord(workouts, draft, i, j) {
  const x = draft?.ex?.[i];
  const s = x?.sets?.[j];
  if (!x || !s || exInfo(x.n).unit !== 'kg') return null;
  const r = s.r || repRange(x.reps)?.[1];
  const v = e1rm(s.kg, r);
  const best = bestExercise(workouts, x.n);
  if (!v || !best) return null;
  const today = Math.max(0, ...x.sets.filter((q, k) => k !== j && q.ok).map((q) => e1rm(q.kg, q.r)));
  if (v <= best.v + 0.01 || v <= today + 0.01) return null;
  return { n: x.n, kg: s.kg, r, prev: { kg: best.kg, r: best.r } };
}

/* Series de la sesión que ya son récord (para marcarlas con la copa) */
export function isRecordSet(workouts, x, s) {
  if (!s.ok || exInfo(x.n).unit !== 'kg') return false;
  const best = bestExercise(workouts, x.n);
  return !!best && e1rm(s.kg, s.r) > best.v + 0.01;
}
