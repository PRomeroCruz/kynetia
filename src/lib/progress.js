import { EVENT, HYROX_DATE, START, addDays, diffDays, today, weekOf, weekStart } from './dates.js';
import { targets } from './metabolism.js';
import { dayTotal } from './nutrition.js';
import { STATIONS } from '../data/hyrox.js';
import { dayScore, hasData, streaks } from './mission.js';
import { e1rm, exInfo, mmss, sessionVolume } from './training.js';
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
export const MEASURE_NAMES = { pecho: 'Pecho', hombros: 'Hombros', brazo: 'Brazo', cintura: 'Cintura', cadera: 'Cadera', muslo: 'Muslo', gemelo: 'Gemelo' };
export const RUN_DISTANCES = [1, 3, 5, 10, 21.1];

/* lower: cuanto menos, mejor (tiempos) · time: se escribe y se muestra como tiempo */
export const GOAL_TYPES = {
  peso: { label: 'Peso corporal', unit: 'kg', hint: 'Ej.: 83' },
  ejercicio: { label: 'Marca de fuerza (1RM)', unit: 'kg', hint: 'Ej.: 100' },
  carrera: { label: 'Distancia de una carrera', unit: 'km', hint: 'Ej.: 10' },
  tiempo: { label: 'Tiempo en una distancia', unit: '', hint: 'Ej.: 27:00', lower: true, time: true },
  sesiones: { label: 'Sesiones de gimnasio', unit: 'sesiones', hint: 'Ej.: 100' },
  racha: { label: 'Racha de días', unit: 'días', hint: 'Ej.: 14' },
  proteina: { label: 'Días llegando a la proteína', unit: 'días', hint: 'Ej.: 10' },
  estacion: { label: 'Test de estación Hyrox', unit: '', hint: 'Ej.: 4:30', lower: true, time: true },
  hyrox: { label: 'Tiempo total de HYROX', unit: '', hint: 'Ej.: 1:45:00', lower: true, time: true },
  medida: { label: 'Medida corporal', unit: 'cm', hint: 'Ej.: 38' }
};

export const DEADLINES = {
  '': 'Sin fecha',
  ahora: 'En 8 semanas',
  hyrox: 'Para tu prueba',
  verano: 'Verano 2027'
};

export const dueDate = (key, from = today()) => (key === 'ahora' ? addDays(from, 56) : key === 'hyrox' ? HYROX_DATE : key === 'verano' ? '2027-07-31' : key || null);

/* Valor actual de un objetivo (null si aún no hay datos) */
export function goalValue(state, g) {
  switch (g.type) {
    case 'peso':
      return currentWeight(state);
    case 'ejercicio': {
      const h = liftHistory(state, g.ex);
      return h.length ? Math.max(...h.map((p) => p.v)) : null;
    }
    case 'carrera': {
      const km = state.runs.map((r) => r.km || 0);
      return km.length ? Math.max(...km) : null;
    }
    case 'tiempo': {
      // Mejor tiempo en una carrera de al menos esa distancia (a tu ritmo medio)
      const t = state.runs.filter((r) => r.km >= g.km && r.min).map((r) => (r.min * 60 * g.km) / r.km);
      return t.length ? Math.min(...t) : null;
    }
    case 'sesiones':
      return state.workouts.length;
    case 'racha':
      return streaks(state).best;
    case 'proteina': {
      const t = targets(state);
      if (!t) return 0;
      return Object.keys(state.food).filter((d) => dayTotal(state, d).p >= t.p * 0.9).length;
    }
    case 'estacion': {
      const t = state.hyroxTests.filter((x) => x.st === g.st).map((x) => x.sec);
      return t.length ? Math.min(...t) : null;
    }
    case 'hyrox': {
      const t = state.hyroxSims.map((x) => x.sec);
      return t.length ? Math.min(...t) : null;
    }
    case 'medida': {
      const m = [...(state.measures || [])].filter((x) => x[g.measure] != null).sort((a, b) => (a.d < b.d ? 1 : -1));
      return m.length ? m[0][g.measure] : null;
    }
    default:
      return null;
  }
}

export function goalProgress(state, g) {
  const now = goalValue(state, g);
  // Peso y medidas pueden ser para bajar (cintura, definir); el resto, cuanto más mejor
  const lower = GOAL_TYPES[g.type]?.lower || ((g.type === 'peso' || g.type === 'medida') && g.start != null && g.target < g.start);
  if (now == null) return { now, pct: 0, done: false, lower };
  const done = lower ? now <= g.target : now >= g.target;
  const start = g.start ?? (lower ? null : 0);
  let pct;
  if (done) pct = 1;
  else if (start == null || start === g.target) pct = lower ? 0.05 : 0;
  else pct = Math.max(0, Math.min(1, (now - start) / (g.target - start)));
  return { now, pct, done, lower };
}

/* Texto de un valor según el tipo (tiempos como 4:30, el resto con su unidad) */
export const goalFormat = (g, v) => {
  if (v == null) return '—';
  const t = GOAL_TYPES[g.type];
  if (t?.time) return mmss(v);
  const n = Number(v).toLocaleString('es-ES', { maximumFractionDigits: 1 });
  const unit = g.type === 'ejercicio' || g.type === 'peso' ? 'kg' : Number(v) === 1 && t?.unit === 'sesiones' ? 'sesión' : Number(v) === 1 && t?.unit === 'días' ? 'día' : t?.unit || '';
  return `${n} ${unit}`.trim();
};

const stationName = (id) => STATIONS.find(([k]) => k === id)?.[1] ?? id;

/* Nombre del objetivo */
export function goalName(g) {
  const v = goalFormat(g, g.target);
  switch (g.type) {
    case 'peso':
      return `Pesar ${v}`;
    case 'ejercicio':
      return `${g.ex}: ${v}`;
    case 'carrera':
      return g.target >= 21 ? 'Correr la media maratón' : `Correr ${v} seguidos`;
    case 'tiempo':
      return `${String(g.km).replace('.', ',')} km en menos de ${v}`;
    case 'sesiones':
      return `${g.target} sesiones de gimnasio`;
    case 'racha':
      return `Racha de ${g.target} días`;
    case 'proteina':
      return `${g.target} días llegando a la proteína`;
    case 'estacion':
      return `${stationName(g.st)} en menos de ${v}`;
    case 'hyrox':
      return `HYROX en menos de ${v}`;
    case 'medida':
      return `${MEASURE_NAMES[g.measure]}: ${v}`;
    default:
      return v;
  }
}

/* Crea un objetivo con su punto de partida */
export function makeGoal(state, g) {
  const start = goalValue(state, g);
  const goal = { ...g, start: start ?? null, created: today(), due: dueDate(g.dueKey || g.due) };
  delete goal.dueKey;
  return { ...goal, n: goalName(goal) };
}

export const sameGoal = (a, b) => a.type === b.type && a.target === b.target && (a.ex || '') === (b.ex || '') && (a.st || '') === (b.st || '') && (a.km || 0) === (b.km || 0) && (a.measure || '') === (b.measure || '');

/* Objetivos sugeridos, calculados con tus datos de ahora */
export function suggestedGoals(state) {
  const w = currentWeight(state) || 80;
  const r5 = (n) => Math.round(n / 2.5) * 2.5;
  const lift = (ex, fallback, pct) => {
    const h = liftHistory(state, ex);
    const best = h.length ? Math.max(...h.map((p) => p.v)) : null;
    return { type: 'ejercicio', ex, target: best ? r5(best * pct) : fallback };
  };
  const arm = [...(state.measures || [])].filter((m) => m.brazo).sort((a, b) => (a.d < b.d ? 1 : -1))[0]?.brazo;
  // No se sugiere lo que ya has conseguido
  const pending = (list) => list.filter((g) => !goalProgress(state, g).done);
  return {
    ahora: pending([
      { type: 'peso', target: Math.round((w + 1.5) * 2) / 2 },
      { type: 'carrera', target: 3 },
      { type: 'carrera', target: 5 },
      { type: 'sesiones', target: 25 },
      { type: 'racha', target: 14 },
      { type: 'proteina', target: 10 },
      lift('Press inclinado con mancuernas', 30, 1.08),
      lift('Elevación lateral en máquina', 40, 1.1)
    ]),
    hyrox: pending([
      { type: 'peso', target: Math.round((w + 3.5) * 2) / 2 },
      { type: 'carrera', target: EVENT.tipo === 'media' ? 21.1 : 10 },
      { type: 'tiempo', km: 5, target: 27 * 60 },
      ...(EVENT.tipo === 'media' ? [{ type: 'tiempo', km: 21.1, target: 2 * 3600 + 10 * 60 }] : EVENT.tipo === '10k' ? [{ type: 'tiempo', km: 10, target: 55 * 60 }] : [{ type: 'tiempo', km: 1, target: 5 * 60 }]),
      { type: 'sesiones', target: 100 },
      ...(EVENT.tipo === 'hyrox' ? [{ type: 'estacion', st: 'ski', target: 270 }, { type: 'hyrox', target: 105 * 60 }] : []),
      lift('Sentadilla hack', 140, 1.15),
      lift('Peso muerto', 140, 1.15)
    ]),
    verano: pending([
      { type: 'carrera', target: 21.1 },
      { type: 'tiempo', km: 21.1, target: 2 * 3600 },
      { type: 'peso', target: Math.round((w + 5) * 2) / 2 },
      lift('Press banca en Smith', 100, 1.2),
      { type: 'sesiones', target: 250 },
      { type: 'medida', measure: 'brazo', target: arm ? Math.round(arm + 2) : 38 }
    ])
  };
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
