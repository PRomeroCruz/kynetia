import { kmPlan, sportsOf } from './plan.js';
import { EVENT, HYROX_DATE, START, addDays, diffDays, mondayOf, today, weekLabel, weekOf, weekStart } from './dates.js';
import { targets } from './metabolism.js';
import { dayTotal } from './nutrition.js';
import { STATIONS } from '../data/hyrox.js';
import { dayScore, hasData, streaks } from './mission.js';
import { e1rm, exInfo, mmss, sessionVolume } from './training.js';
import { currentWeight } from './nutrition.js';
import { DEFAULT_CONFIG } from './generator.js';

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
    out.push({ ...weekStats(state, from), week, planKm: weekLabel(week) ? kmPlan(week) : null });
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
  medida: { label: 'Medida corporal', unit: 'cm', hint: 'Ej.: 38' },
  natacion: { label: 'Distancia nadando seguido', unit: 'm', hint: 'Ej.: 1500' },
  nadoTiempo: { label: 'Tiempo nadando una distancia', unit: '', hint: 'Ej.: 30:00', lower: true, time: true },
  bici: { label: 'Distancia en una salida en bici', unit: 'km', hint: 'Ej.: 100' },
  biciVel: { label: 'Velocidad media en bici', unit: 'km/h', hint: 'Ej.: 28' },
  kmSemana: { label: 'Kilómetros corriendo en una semana', unit: 'km', hint: 'Ej.: 30' }
};

/* Tipos de objetivo agrupados por deporte (para el formulario) */
export const GOAL_GROUPS = [
  ['Cuerpo', ['peso', 'medida']],
  ['Gimnasio', ['ejercicio', 'sesiones']],
  ['Carrera', ['carrera', 'tiempo', 'kmSemana']],
  ['Natación', ['natacion', 'nadoTiempo']],
  ['Ciclismo', ['bici', 'biciVel']],
  ['HYROX', ['hyrox', 'estacion']],
  ['Hábitos', ['racha', 'proteina']]
];
export const SWIM_DISTANCES = [400, 750, 1000, 1500, 1900, 3800];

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
    case 'natacion': {
      const m = (state.swims || []).map((x) => x.m || 0);
      return m.length ? Math.max(...m) : null;
    }
    case 'nadoTiempo': {
      // Mejor tiempo en una sesión de al menos esa distancia (a tu ritmo medio)
      const t = (state.swims || []).filter((x) => x.m >= g.m && x.min).map((x) => (x.min * 60 * g.m) / x.m);
      return t.length ? Math.min(...t) : null;
    }
    case 'bici': {
      const km = (state.rides || []).map((x) => x.km || 0);
      return km.length ? Math.max(...km) : null;
    }
    case 'biciVel': {
      const v = (state.rides || []).filter((x) => x.km >= 15 && x.min).map((x) => x.km / (x.min / 60));
      return v.length ? Math.round(Math.max(...v) * 10) / 10 : null;
    }
    case 'kmSemana': {
      const byWeek = {};
      state.runs.forEach((r) => {
        const k = mondayOf(r.d);
        byWeek[k] = (byWeek[k] || 0) + (r.km || 0);
      });
      const v = Object.values(byWeek);
      return v.length ? Math.round(Math.max(...v) * 10) / 10 : null;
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
    case 'natacion':
      return `Nadar ${v} seguidos`;
    case 'nadoTiempo':
      return `${Number(g.m).toLocaleString('es-ES')} m nadando en menos de ${v}`;
    case 'bici':
      return `Salida en bici de ${v}`;
    case 'biciVel':
      return `Rodar a ${v} de media`;
    case 'kmSemana':
      return `${v} corriendo en una semana`;
    default:
      return v;
  }
}

/* Crea un objetivo con su punto de partida */
export function makeGoal(state, g) {
  const start = goalValue(state, g);
  const goal = { ...g, start: start ?? null, created: today(), due: dueDate(g.dueKey || g.due) };
  delete goal.dueKey;
  delete goal.why;
  return { ...goal, n: goalName(goal) };
}

export const sameGoal = (a, b) => a.type === b.type && a.target === b.target && (a.ex || '') === (b.ex || '') && (a.st || '') === (b.st || '') && (a.km || 0) === (b.km || 0) && (a.measure || '') === (b.measure || '') && (a.m || 0) === (b.m || 0);

/* Ejercicio estrella de cada prioridad (el primero que ya hayas registrado, si hay) */
const PRIO_LIFTS = {
  pecho: [['Press banca en Smith', 70], ['Press inclinado con mancuernas', 28]],
  hombro: [['Press de hombros con mancuernas', 24], ['Elevación lateral en máquina', 35]],
  brazos: [['Curl predicador en máquina', 35], ['Extensión de tríceps en polea', 35]],
  pierna: [['Sentadilla hack', 120], ['Peso muerto rumano', 100]],
  espalda: [['Jalón al pecho', 70], ['Remo sentado agarre en V', 70]]
};
const OBJ_TEXT = { definir: 'definir', mantener: 'mantener', volumen: 'volumen' };

/* Objetivos sugeridos, según lo que pide cada usuario:
   su objetivo (definir / mantener / volumen), su prueba, su plan
   (días, prioridades, si corre o hace Hyrox) y sus marcas de ahora */
export function suggestedGoals(state) {
  const s = state.settings || {};
  const obj = OBJ_TEXT[s.objetivo] ? s.objetivo : 'volumen';
  const cfg = { ...DEFAULT_CONFIG, ...(state.plan?.config || {}) };
  const tipo = EVENT.tipo;
  const hyrox = tipo === 'hyrox' || (tipo === 'ninguna' && cfg.hyrox !== false);
  const dep = Array.isArray(s.deportes) && s.deportes.length ? s.deportes : null;
  const does = (k) => (dep ? dep.includes(k) : k === 'gym' ? cfg.gym !== false : !!cfg[k]);
  const runner = (dep ? dep.includes('run') : cfg.run !== false) || tipo === 'media' || tipo === '10k';
  const gymmer = does('gym');
  // Natación y bici: la siguiente distancia por encima de tu mejor sesión
  const bestSwim = Math.max(0, ...(state.swims || []).map((x) => x.m || 0));
  const nextSwim = [400, 750, 1000, 1500, 2000, 3000, 3800].find((m) => m > bestSwim) || 3800;
  const bestRide = Math.max(0, ...(state.rides || []).map((x) => x.km || 0));
  const nextRide = [30, 50, 75, 100, 150, 200].find((k) => k > bestRide) || 200;
  const swim = (g) => (does('swim') ? [{ ...g, why: 'Porque nadas en tu plan' }] : []);
  const bike = (g) => (does('bike') ? [{ ...g, why: tipo === 'ciclismo' ? 'Para tu prueba de ciclismo' : 'Porque haces bici en tu plan' }] : []);
  const prio = (cfg.prio?.length ? cfg.prio : ['pecho', 'pierna']).filter((p) => PRIO_LIFTS[p]);
  const w = currentWeight(state);
  const half = (n) => Math.round(n * 2) / 2;
  const r5 = (n) => Math.round(n / 2.5) * 2.5;
  const r5i = (n) => Math.max(5, Math.round(n / 5) * 5);
  const weeksToEvent = Math.max(4, Math.round(diffDays(today(), HYROX_DATE) / 7));
  const why = {
    peso: `Por tu objetivo: ${GOALS_LABEL[obj]}`,
    prio: (p) => `Tu prioridad: ${PRIO_LABEL[p]}`,
    run: tipo === 'media' ? 'Para tu media maratón' : tipo === '10k' ? 'Para tus 10 km' : 'Porque corres en tu plan',
    hyrox: 'Para tu HYROX',
    days: `Con ${cfg.days} días de gimnasio por semana`
  };

  // Fuerza: el ejercicio de cada prioridad que ya hayas hecho; si no, el primero
  const lift = (p, i, pct) => {
    const options = PRIO_LIFTS[p];
    const pickEx = options.find(([ex]) => liftHistory(state, ex).length) || options[i % options.length];
    const [ex, fallback] = pickEx;
    const h = liftHistory(state, ex);
    const best = h.length ? Math.max(...h.map((q) => q.v)) : null;
    return { type: 'ejercicio', ex, target: r5(best ? best * pct : (fallback * pct) / 1.08), why: why.prio(p) };
  };
  const lifts = (pct, n) => prio.slice(0, n).map((p, i) => lift(p, i, pct));

  // Peso corporal según el objetivo (definir baja, volumen sube, mantener no toca la báscula)
  const weight = (ahora, evento, despues) => (w && obj !== 'mantener' ? [ahora, evento, despues].map((d) => ({ type: 'peso', target: half(w + (obj === 'definir' ? -d : d)), why: why.peso })) : [null, null, null]);
  const [pesoA, pesoE, pesoD] = obj === 'definir' ? weight(2, 4, 6) : weight(1.5, 3, 5);

  // Medidas: cintura si defines o mantienes (si ya te la has medido), brazo si haces volumen
  const lastMeasure = (k) => [...(state.measures || [])].filter((m) => m[k] != null).sort((a, b) => (a.d < b.d ? 1 : -1))[0]?.[k];
  const cintura = lastMeasure('cintura');
  const brazo = lastMeasure('brazo');
  const measure = (cm) =>
    obj === 'volumen' || !cintura
      ? { type: 'medida', measure: 'brazo', target: brazo ? Math.round(brazo + cm) : 38, why: 'Más músculo, medido en cm' }
      : { type: 'medida', measure: 'cintura', target: Math.round(cintura - cm * 2), why: 'Menos cintura, la mejor señal de que pierdes grasa' };

  // Carrera: la siguiente distancia por encima de la que ya corres
  const longest = Math.max(0, ...state.runs.map((r) => r.km || 0));
  const nextKm = [3, 5, 10, 15, 21.1].find((k) => k > longest) || 21.1;
  const pace5 = goalValue(state, { type: 'tiempo', km: 5 });
  const run = (g) => (runner ? [{ ...g, why: why.run }] : []);
  const eventRun =
    tipo === 'media'
      ? [{ type: 'carrera', target: 21.1 }, { type: 'tiempo', km: 21.1, target: 2 * 3600 + 10 * 60 }]
      : tipo === '10k'
        ? [{ type: 'carrera', target: 10 }, { type: 'tiempo', km: 10, target: pace5 ? Math.round((pace5 * 2.1) / 15) * 15 : 55 * 60 }]
        : [
          nextKm < 10 ? { type: 'carrera', target: 10 } : { type: 'tiempo', km: 10, target: pace5 ? Math.round((pace5 * 2.05) / 30) * 30 : 55 * 60 },
          { type: 'tiempo', km: 5, target: pace5 ? Math.round((pace5 * 0.94) / 15) * 15 : 27 * 60 }
        ];

  // Hyrox: tu mejor simulacro menos un poco, o una marca de inicio razonable
  const sims = state.hyroxSims.map((x) => x.sec);
  const bestSim = sims.length ? Math.min(...sims) : null;
  const hyroxGoals = hyrox
    ? [
        { type: 'estacion', st: 'ski', target: 270, why: why.hyrox },
        { type: 'estacion', st: 'wb', target: 360, why: why.hyrox },
        { type: 'hyrox', target: bestSim ? Math.round((bestSim * 0.95) / 60) * 60 : 105 * 60, why: why.hyrox }
      ]
    : [];

  const sessions = state.workouts.length;
  // Se mira con su punto de partida (así sabe si es para bajar, como el peso al definir)
  const clean = (list) => list.filter(Boolean).filter((g) => !goalProgress(state, { ...g, start: goalValue(state, g) }).done);
  return {
    ahora: clean([
      pesoA,
      ...(gymmer ? lifts(1.08, 2) : []),
      ...run({ type: 'carrera', target: nextKm }),
      ...swim({ type: 'natacion', target: nextSwim }),
      ...bike({ type: 'bici', target: nextRide }),
      gymmer && { type: 'sesiones', target: sessions + r5i(cfg.days * 8 * 0.85), why: why.days },
      { type: 'racha', target: 14, why: 'La constancia es lo que más cuenta' },
      { type: 'proteina', target: Math.max(10, goalValue(state, { type: 'proteina' }) + 10), why: obj === 'definir' ? 'Clave para no perder músculo mientras defines' : 'Clave para ganar músculo' },
      measure(1)
    ]),
    hyrox: clean([
      pesoE,
      ...(gymmer ? lifts(1.15, 3) : []),
      ...(runner ? eventRun.map((g) => ({ ...g, why: why.run })) : []),
      ...swim({ type: 'nadoTiempo', m: 1500, target: 35 * 60 }),
      ...bike({ type: 'biciVel', target: 28 }),
      ...hyroxGoals.filter((g) => tipo === 'hyrox' || g.type !== 'hyrox'),
      gymmer && { type: 'sesiones', target: sessions + r5i(cfg.days * weeksToEvent * 0.85), why: why.days },
      { type: 'racha', target: 30, why: 'Un mes sin fallar' }
    ]),
    verano: clean([
      pesoD,
      ...(gymmer ? lifts(1.25, 4) : []),
      ...run({ type: 'carrera', target: 21.1 }),
      ...swim({ type: 'natacion', target: 3800 }),
      ...bike({ type: 'bici', target: Math.max(100, nextRide) }),
      ...(runner && tipo === 'media' ? [{ type: 'tiempo', km: 21.1, target: 2 * 3600, why: why.run }] : []),
      gymmer && { type: 'sesiones', target: sessions + r5i(cfg.days * 30 * 0.85), why: why.days },
      measure(2)
    ])
  };
}

const GOALS_LABEL = { definir: 'definir', mantener: 'mantener tu peso', volumen: 'volumen limpio' };
const PRIO_LABEL = { pecho: 'pecho', hombro: 'hombros', brazos: 'brazos', pierna: 'piernas y glúteo', espalda: 'espalda' };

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
  const swims = state.swims || [];
  const rides = state.rides || [];
  const acts = state.activities || [];
  const swimTotal = swims.reduce((a, r) => a + (r.m || 0), 0);
  const swimLongest = Math.max(0, ...swims.map((r) => r.m || 0));
  const bikeLongest = Math.max(0, ...rides.map((r) => r.km || 0));
  const bikeTotal = rides.reduce((a, r) => a + (r.km || 0), 0);
  // Solo los logros de tus deportes (los generales salen siempre)
  const sp = sportsOf(state);
  const does = (k) => sp.includes(k) || (k === 'gym' && sessions > 0) || (k === 'run' && state.runs.length > 0) || (k === 'swim' && swims.length > 0) || (k === 'bike' && rides.length > 0) || (k === 'other' && acts.length > 0) || (k === 'hyrox' && state.hyroxTests.length + state.hyroxSims.length > 0);
  const list = [
    ['gym', 'primera', 'Primer día', 'Guarda tu primera sesión de gimnasio', sessions >= 1, 'pesa'],
    ['gym', 's10', 'Constante', '10 sesiones de gimnasio', sessions >= 10, 'pesa'],
    ['gym', 's50', 'Máquina', '50 sesiones de gimnasio', sessions >= 50, 'pesa'],
    ['gym', 's100', 'Centenario', '100 sesiones de gimnasio', sessions >= 100, 'trofeo'],
    ['gym', 't10', '10 toneladas', 'Levanta 10 t en total', tonnes >= 10, 'trofeo'],
    ['gym', 't100', '100 toneladas', 'Levanta 100 t en total', tonnes >= 100, 'trofeo'],
    ['run', 'k5', 'Primeros 5 km', 'Corre 5 km seguidos', longest >= 5, 'ruta'],
    ['run', 'k10', 'Doble dígito', 'Corre 10 km seguidos', longest >= 10, 'ruta'],
    ['run', 'k21', 'Media maratón', 'Corre 21,1 km', longest >= 21.1, 'ruta'],
    ['run', 'k100', '100 km', '100 km corridos en total', totalKm >= 100, 'ruta'],
    ['swim', 'n1', 'Al agua', 'Tu primera sesión de natación', swims.length >= 1, 'gota'],
    ['swim', 'n1500', 'Milla de piscina', 'Nada 1.500 m en una sesión', swimLongest >= 1500, 'gota'],
    ['swim', 'n3000', 'Fondo', 'Nada 3.000 m en una sesión', swimLongest >= 3000, 'gota'],
    ['swim', 'n50k', '50 km nadando', '50.000 m nadados en total', swimTotal >= 50000, 'trofeo'],
    ['bike', 'b1', 'A rodar', 'Tu primera salida en bici', rides.length >= 1, 'bici'],
    ['bike', 'b50', 'Medio centenar', 'Una salida de 50 km', bikeLongest >= 50, 'bici'],
    ['bike', 'b100', 'Centenario en bici', 'Una salida de 100 km', bikeLongest >= 100, 'bici'],
    ['bike', 'b1000', '1.000 km', '1.000 km en bici en total', bikeTotal >= 1000, 'trofeo'],
    ['other', 'o1', 'Otro deporte', 'Apunta tu primera actividad', acts.length >= 1, 'fuego'],
    ['other', 'o20', 'Polideportivo', '20 sesiones de otros deportes', acts.length >= 20, 'trofeo'],
    ['all', 'r7', 'Una semana', 'Racha de 7 días', st.best >= 7, 'fuego'],
    ['all', 'r30', 'Un mes', 'Racha de 30 días', st.best >= 30, 'fuego'],
    ['all', 'perfecta', 'Semana perfecta', 'Una semana del plan con todos los días al 80 %', perfectWeek, 'calendario'],
    ['peso', 'peso10', 'Báscula', '10 pesajes', weighins >= 10, 'balanza'],
    ['comida', 'batido', 'Batidos', '30 comidas guardadas añadidas', shakes >= 30, 'comida'],
    ['hyrox', 'hyrox', 'Primer test', 'Un test de estación Hyrox', state.hyroxTests.length >= 1, 'cronometro'],
    ['hyrox', 'sim', 'Simulacro', 'Una simulación Hyrox completa', state.hyroxSims.length >= 1, 'cronometro'],
    ['all', 'meta', 'Objetivo cumplido', 'Cumple uno de tus objetivos', (state.goals || []).some((g) => goalProgress(state, g).done), 'escudo']
  ].filter(([k]) => k === 'all' || (k === 'peso' ? state.settings?.peso !== false : k === 'comida' ? state.settings?.comida !== false : does(k)));
  return list.map(([, id, name, desc, done, icon]) => ({ id, name, desc, done, icon }));
}

