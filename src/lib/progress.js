import { HYROX_DATE, START, addDays, diffDays, today, weekOf, weekStart } from './dates.js';
import { dayScore, hasData, streaks } from './mission.js';
import { e1rm, exInfo, sessionVolume } from './training.js';
import { currentWeight } from './nutrition.js';
import { KM_PLAN } from '../data/plan.js';

/* =========================================================
   Progreso: semanas, calendario, objetivos y logros
   ========================================================= */

const inRange = (d, from, to) => d >= from && d <= to;

/* Resumen de una semana (lunes a domingo) */
export function weekStats(state, from) {
  const to = addDays(from, 6);
  const gym = state.workouts.filter((w) => inRange(w.d, from, to));
  const runs = state.runs.filter((r) => inRange(r.d, from, to));
  const scored = Array.from({ length: 7 }, (_, i) => addDays(from, i)).filter((d) => d <= today() && hasData(state, d));
  const ws = state.body.filter((b) => b.peso != null && inRange(b.d, from, to));
  return {
    from,
    sessions: gym.length,
    km: runs.reduce((a, r) => a + (r.km || 0), 0),
    tonnes: gym.reduce((a, w) => a + sessionVolume(w), 0) / 1000,
    score: scored.length ? scored.reduce((a, d) => a + dayScore(state, d), 0) / scored.length : null,
    weight: ws.length ? ws.reduce((a, b) => a + b.peso, 0) / ws.length : null
  };
}

/* Las últimas `n` semanas, de la más antigua a la actual */
export function lastWeeks(state, n) {
  const w = weekOf(today());
  const out = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const week = w - i;
    const from = weekStart(week);
    out.push({ ...weekStats(state, from), week, planKm: week >= 1 && week <= 20 ? KM_PLAN[week] : null });
  }
  return out;
}

/* Calendario: días del plan (o las últimas 20 semanas si aún no empezó) */
export function calendar(state) {
  const first = today() < START ? addDays(weekStart(weekOf(today())), -19 * 7) : START;
  const last = addDays(first, 20 * 7 - 1);
  const t = today();
  const weeks = [];
  for (let w = 0; w < 20; w += 1) {
    const days = [];
    for (let i = 0; i < 7; i += 1) {
      const d = addDays(first, w * 7 + i);
      const future = d > t;
      const level = future || !hasData(state, d) ? (future ? -1 : 0) : Math.max(1, Math.ceil(dayScore(state, d) * 4));
      days.push({ d, level, future, hyrox: d === HYROX_DATE });
    }
    weeks.push(days);
  }
  return { weeks, first, last };
}

/* Mini calendario de las últimas `n` semanas (para el perfil) */
export function recentGrid(state, n = 12) {
  const start = addDays(today(), -((n - 1) * 7 + ((new Date().getDay() + 6) % 7)));
  return Array.from({ length: n }, (_, w) =>
    Array.from({ length: 7 }, (_, i) => {
      const d = addDays(start, w * 7 + i);
      const future = d > today();
      return { d, level: future ? -1 : hasData(state, d) ? Math.max(1, Math.ceil(dayScore(state, d) * 4)) : 0 };
    })
  );
}

/* Evolución del 1RM estimado de un ejercicio (mejor serie de cada sesión) */
export function liftHistory(state, name) {
  return state.workouts
    .map((w) => {
      const x = w.ex.find((e) => e.n === name);
      if (!x) return null;
      const v = Math.max(0, ...x.sets.map((s) => e1rm(s.kg, s.r)));
      return v ? { d: w.d, v } : null;
    })
    .filter(Boolean)
    .sort((a, b) => (a.d < b.d ? -1 : 1));
}

/* Ejercicios con peso que has hecho, del más al menos frecuente */
export function loggedLifts(state) {
  const count = {};
  state.workouts.forEach((w) => w.ex.forEach((x) => exInfo(x.n).unit === 'kg' && x.sets.some((s) => s.kg) && (count[x.n] = (count[x.n] || 0) + 1)));
  return Object.keys(count).sort((a, b) => count[b] - count[a]);
}

/* ---------- Objetivos ---------- */
export const GOAL_TYPES = {
  peso: { label: 'Peso corporal', unit: 'kg', hint: 'Ej.: 83 kg' },
  ejercicio: { label: 'Marca de fuerza (1RM)', unit: 'kg', hint: 'Ej.: press banca 100 kg' },
  carrera: { label: 'Distancia de una carrera', unit: 'km', hint: 'Ej.: 21,1 km' },
  sesiones: { label: 'Sesiones de gimnasio', unit: 'sesiones', hint: 'Ej.: 100 sesiones' }
};

export function goalProgress(state, g) {
  let now = 0;
  let start = g.start ?? 0;
  if (g.type === 'peso') now = currentWeight(state) ?? start;
  if (g.type === 'ejercicio') now = Math.max(0, ...liftHistory(state, g.ex).map((p) => p.v));
  if (g.type === 'carrera') now = Math.max(0, ...state.runs.map((r) => r.km || 0));
  if (g.type === 'sesiones') now = state.workouts.length;
  const span = g.target - start;
  const pct = span === 0 ? 1 : Math.max(0, Math.min(1, (now - start) / span));
  return { now, pct, done: pct >= 1 };
}

/* ---------- Logros ---------- */
export function badges(state) {
  const sessions = state.workouts.length;
  const tonnes = state.workouts.reduce((a, w) => a + sessionVolume(w), 0) / 1000;
  const longest = Math.max(0, ...state.runs.map((r) => r.km || 0));
  const totalKm = state.runs.reduce((a, r) => a + (r.km || 0), 0);
  const st = streaks(state);
  const weighins = state.body.filter((b) => b.peso != null).length;
  const shakes = Object.values(state.food).flat().filter((i) => i.src === 'tpl').length;
  const perfectWeek = Array.from({ length: 20 }, (_, i) => weekStart(i + 1)).some((from) =>
    Array.from({ length: 7 }, (_, j) => addDays(from, j)).every((d) => d <= today() && dayScore(state, d) >= 0.8)
  );
  const list = [
    ['primera', 'Primer día', 'Guarda tu primera sesión de gimnasio', sessions >= 1, 'pesa'],
    ['s10', 'Constante', '10 sesiones de gimnasio', sessions >= 10, 'pesa'],
    ['s50', 'Máquina', '50 sesiones de gimnasio', sessions >= 50, 'pesa'],
    ['s100', 'Centenario', '100 sesiones de gimnasio', sessions >= 100, 'trofeo'],
    ['t10', '10 toneladas', 'Levanta 10 t en total', tonnes >= 10, 'trofeo'],
    ['t100', '100 toneladas', 'Levanta 100 t en total', tonnes >= 100, 'trofeo'],
    ['k5', 'Primeros 5 km', 'Corre 5 km seguidos', longest >= 5, 'ruta'],
    ['k10', 'Doble dígito', 'Corre 10 km seguidos', longest >= 10, 'ruta'],
    ['k21', 'Media maratón', 'Corre 21,1 km', longest >= 21.1, 'ruta'],
    ['k100', '100 km', '100 km corridos en total', totalKm >= 100, 'ruta'],
    ['r7', 'Una semana', 'Racha de 7 días', st.best >= 7, 'fuego'],
    ['r30', 'Un mes', 'Racha de 30 días', st.best >= 30, 'fuego'],
    ['perfecta', 'Semana perfecta', 'Una semana del plan con todos los días al 80 %', perfectWeek, 'calendario'],
    ['peso10', 'Báscula', '10 pesajes', weighins >= 10, 'balanza'],
    ['batido', 'Batidos', '30 comidas guardadas añadidas', shakes >= 30, 'comida'],
    ['hyrox', 'Primer test', 'Un test de estación Hyrox', state.hyroxTests.length >= 1, 'cronometro'],
    ['sim', 'Simulacro', 'Una simulación Hyrox completa', state.hyroxSims.length >= 1, 'cronometro'],
    ['meta', 'Objetivo cumplido', 'Cumple uno de tus objetivos', (state.goals || []).some((g) => goalProgress(state, g).done), 'escudo']
  ];
  return list.map(([id, name, desc, done, icon]) => ({ id, name, desc, done, icon }));
}

/* Días que faltan para el HYROX y semana del plan */
export const countdown = () => ({ days: Math.max(0, diffDays(today(), HYROX_DATE)), week: weekOf(today()) });
