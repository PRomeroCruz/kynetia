import { addDays, mondayOf, today } from './dates.js';
import { dayScore, hasData, streaks } from './mission.js';
import { e1rm, exInfo, sessionVolume } from './training.js';

/* =========================================================
   Resumen semanal (lunes a domingo) y récords personales
   ========================================================= */

const inRange = (d, from, to) => d >= from && d <= to;

/* Mejor 1RM estimado de cada ejercicio con peso, en los entrenos que pasen el filtro */
function bests(workouts, keep) {
  const out = {};
  workouts.filter(keep).forEach((w) =>
    w.ex.forEach((x) => {
      if (exInfo(x.n).unit !== 'kg') return;
      x.sets.forEach((s) => {
        const v = e1rm(s.kg, s.r);
        if (v && (!out[x.n] || v > out[x.n].v)) out[x.n] = { v, kg: s.kg, r: s.r, d: w.d };
      });
    })
  );
  return out;
}

/* Récords de una semana: ejercicios que ya habías hecho antes y en los que has superado tu mejor marca */
export function weekRecords(state, from) {
  const to = addDays(from, 6);
  const before = bests(state.workouts, (w) => w.d < from);
  const week = bests(state.workouts, (w) => inRange(w.d, from, to));
  return Object.entries(week)
    .filter(([n, b]) => before[n] && b.v > before[n].v + 0.01)
    .map(([n, b]) => ({ n, kg: b.kg, r: b.r, d: b.d, gain: b.v - before[n].v }))
    .sort((a, b) => b.gain - a.gain);
}

/* Números de una semana */
export function weekNumbers(state, from) {
  const to = addDays(from, 6);
  const gym = state.workouts.filter((w) => inRange(w.d, from, to));
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i)).filter((d) => d <= today());
  const won = days.filter((d) => hasData(state, d) && dayScore(state, d) >= 0.8).length;
  return {
    from,
    to,
    sessions: gym.length,
    kg: Math.round(gym.reduce((a, w) => a + sessionVolume(w), 0)),
    run: (state.runs || []).filter((r) => inRange(r.d, from, to)).reduce((a, r) => a + (r.km || 0), 0),
    bike: (state.rides || []).filter((r) => inRange(r.d, from, to)).reduce((a, r) => a + (r.km || 0), 0),
    swim: (state.swims || []).filter((r) => inRange(r.d, from, to)).reduce((a, r) => a + (r.m || 0), 0),
    won,
    records: weekRecords(state, from)
  };
}

/**
 * Resumen para la tarjeta de Hoy:
 * - domingo: la semana que termina hoy
 * - lunes: la semana que acabó ayer
 * - el resto de días, null (no se muestra)
 */
export function weeklySummary(state, d = today()) {
  const monday = mondayOf(d);
  const dow = Math.round((Date.parse(d) - Date.parse(monday)) / 86400000);
  const from = dow === 6 ? monday : dow === 0 ? addDays(monday, -7) : null;
  if (!from) return null;
  const cur = weekNumbers(state, from);
  const prev = weekNumbers(state, addDays(from, -7));
  const empty = !cur.sessions && !cur.run && !cur.bike && !cur.swim && !cur.won;
  if (empty) return null;
  return { ...cur, prev, streak: streaks(state).current, closing: dow === 6 };
}

/* Diferencia en % entre dos valores (null si no hay base para comparar) */
export const deltaPct = (now, before) => (before > 0 ? Math.round(((now - before) / before) * 100) : null);

