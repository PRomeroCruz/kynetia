import { addDays, today } from './dates.js';
import { e1rm, exInfo, sessionVolume } from './training.js';
import { streaks } from './mission.js';
import { sportsOf } from './plan.js';

/* =========================================================
   Amigos: el resumen que ve un amigo de ti (y tú de él).
   Solo números de entreno: nada de peso corporal, comida ni notas.
   Se calcula igual en el servidor (para el amigo) y en la app (para ti).
   ========================================================= */
const list = (v) => (Array.isArray(v) ? v : []);
const r1 = (n) => Math.round(n * 10) / 10;

/* Mejor tiempo (en minutos) para una distancia: carreras de esa distancia o más, a su ritmo */
function bestFor(runs, km) {
  const ok = runs.filter((r) => r.km >= km * 0.98 && r.min > 0);
  if (!ok.length) return null;
  return Math.round(Math.min(...ok.map((r) => (r.min / r.km) * km)) * 10) / 10;
}

const sum = (xs, f) => xs.reduce((a, x) => a + (Number(f(x)) || 0), 0);
const maxOf = (xs, f) => (xs.length ? Math.max(...xs.map((x) => Number(f(x)) || 0)) : null);

/* Deportes que hace cada uno: los que eligió en su plan (y otro deporte, por su clave) */
function sportsList(state) {
  let sp = [];
  try {
    sp = sportsOf(state);
  } catch {
    sp = [];
  }
  return sp.filter((k) => ['gym', 'run', 'bike', 'swim', 'hyrox', 'other'].includes(k));
}

export function friendStats(raw = {}, d = today()) {
  const state = { workouts: [], runs: [], rides: [], swims: [], activities: [], hyroxSims: [], hyroxTests: [], habits: {}, food: {}, body: [], ...raw };
  const from = addDays(d, -29);
  const from84 = addDays(d, -83);
  const last30 = (xs) => list(xs).filter((x) => x?.d >= from && x.d <= d);
  const workouts = list(state.workouts);
  const runs = list(state.runs).filter((r) => r && Number(r.km) > 0);
  const rides = list(state.rides).filter((r) => r && (Number(r.km) > 0 || Number(r.min) > 0));
  const swims = list(state.swims).filter((r) => r && Number(r.m) > 0);
  const acts = list(state.activities);
  const all = [...workouts, ...runs, ...rides, ...swims, ...acts];

  // Mejores marcas de fuerza (1RM estimado) por ejercicio y cuántas se han batido este mes
  const lifts = {};
  const liftDay = {};
  [...workouts]
    .sort((a, b) => (a.d < b.d ? -1 : 1))
    .forEach((w) =>
      list(w?.ex).forEach((x) => {
        if (!x?.n || exInfo(x.n).unit !== 'kg') return;
        list(x.sets).forEach((st) => {
          const v = e1rm(Number(st?.kg), Number(st?.r));
          if (v && (!lifts[x.n] || v > lifts[x.n])) {
            lifts[x.n] = Math.round(v * 10) / 10;
            liftDay[x.n] = w.d;
          }
        });
      })
    );

  let st = { current: 0, best: 0 };
  try {
    st = streaks(state);
  } catch {
    /* sin racha */
  }

  const w30 = last30(workouts);
  const r30 = last30(runs);
  const b30 = last30(rides);
  const s30 = last30(swims);
  const a30 = last30(acts);
  const mins = (x) => Number(x.min) || (x.dur ? x.dur / 60 : 0);
  const runPace = (xs) => (sum(xs, (r) => r.km) && sum(xs, (r) => r.min) ? sum(xs, (r) => r.min) / sum(xs, (r) => r.km) : null);
  const swimPaces = swims.filter((x) => x.m >= 400 && x.min > 0).map((x) => (x.min / x.m) * 100);
  const sims = list(state.hyroxSims).map((x) => Number(x.sec)).filter((x) => x > 0);
  // Deporte «otro» más hecho (para saber si es el mismo que el de tu amigo)
  const counts = {};
  acts.forEach((a) => a?.s && (counts[a.s] = (counts[a.s] || 0) + 1));
  const otherKey = state.plan?.config?.otherSport || Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

  return {
    sports: sportsList(state),
    otherKey,
    general: {
      sessions30: w30.length + r30.length + b30.length + s30.length + a30.length,
      days30: new Set(last30(all).map((x) => x.d)).size,
      hours30: r1(sum(last30(all), mins) / 60),
      weekAvg: r1(all.filter((x) => x?.d >= from84 && x.d <= d).length / 12),
      streak: st.current || 0,
      bestStreak: st.best || 0
    },
    gym: {
      n30: w30.length,
      tonnes30: r1(sum(w30, sessionVolume) / 1000),
      sets30: sum(w30, (w) => list(w.ex).reduce((a, x) => a + list(x.sets).filter((q) => q?.ok !== false).length, 0)),
      prs30: Object.values(liftDay).filter((x) => x >= from && x <= d).length,
      lifts: Object.keys(lifts).length
    },
    run: {
      n30: r30.length,
      km30: r1(sum(r30, (r) => r.km)),
      pace30: runPace(r30) && r1(runPace(r30) * 100) / 100,
      longest: runs.length ? r1(maxOf(runs, (r) => r.km)) : null,
      best5k: bestFor(runs, 5),
      best10k: bestFor(runs, 10),
      best21k: bestFor(runs, 21.1)
    },
    bike: {
      n30: b30.length,
      km30: r1(sum(b30, (r) => r.km)),
      hours30: r1(sum(b30, (r) => r.min) / 60),
      longest: rides.length ? r1(maxOf(rides, (r) => r.km)) : null,
      speed30: sum(b30, (r) => r.km) && sum(b30, (r) => r.min) ? r1(sum(b30, (r) => r.km) / (sum(b30, (r) => r.min) / 60)) : null
    },
    swim: {
      n30: s30.length,
      m30: Math.round(sum(s30, (r) => r.m)),
      longest: swims.length ? Math.round(maxOf(swims, (r) => r.m)) : null,
      pace100: swimPaces.length ? r1(Math.min(...swimPaces) * 100) / 100 : null
    },
    hyrox: {
      sims: sims.length,
      bestSim: sims.length ? r1(Math.min(...sims) / 60) : null,
      tests: list(state.hyroxTests).length
    },
    other: { n30: a30.length, hours30: r1(sum(a30, (a) => a.min) / 60) },
    lifts
  };
}

/* Secciones de la comparación: [id, título, filas [clave, etiqueta, unidad, ¿más es mejor?]] */
export const SECTIONS = [
  ['general', 'En general', [
    ['sessions30', 'Sesiones (30 días)', '', true],
    ['days30', 'Días entrenados (30 días)', 'días', true],
    ['hours30', 'Horas entrenando (30 días)', 'h', true],
    ['weekAvg', 'Sesiones por semana (media de 12)', '', true],
    ['streak', 'Racha actual', 'días', true],
    ['bestStreak', 'Mejor racha', 'días', true]
  ]],
  ['gym', 'Gimnasio', [
    ['n30', 'Entrenos (30 días)', '', true],
    ['tonnes30', 'Toneladas levantadas (30 días)', 't', true],
    ['sets30', 'Series hechas (30 días)', '', true],
    ['prs30', 'Marcas batidas (30 días)', '', true],
    ['lifts', 'Ejercicios con marca', '', true]
  ]],
  ['run', 'Carrera', [
    ['n30', 'Salidas (30 días)', '', true],
    ['km30', 'Km corridos (30 días)', 'km', true],
    ['pace30', 'Ritmo medio (30 días)', 'pace', false],
    ['longest', 'Carrera más larga', 'km', true],
    ['best5k', 'Mejor 5 km', 'time', false],
    ['best10k', 'Mejor 10 km', 'time', false],
    ['best21k', 'Mejor media maratón', 'time', false]
  ]],
  ['bike', 'Ciclismo', [
    ['n30', 'Salidas (30 días)', '', true],
    ['km30', 'Km en bici (30 días)', 'km', true],
    ['hours30', 'Horas en bici (30 días)', 'h', true],
    ['speed30', 'Velocidad media (30 días)', 'km/h', true],
    ['longest', 'Salida más larga', 'km', true]
  ]],
  ['swim', 'Natación', [
    ['n30', 'Sesiones (30 días)', '', true],
    ['m30', 'Metros nadando (30 días)', 'm', true],
    ['longest', 'Sesión más larga', 'm', true],
    ['pace100', 'Mejor ritmo (100 m)', 'pace100', false]
  ]],
  ['hyrox', 'HYROX', [
    ['bestSim', 'Mejor simulación', 'time', false],
    ['sims', 'Simulaciones hechas', '', true],
    ['tests', 'Tests de estaciones', '', true]
  ]],
  ['other', 'Otro deporte', [
    ['n30', 'Sesiones (30 días)', '', true],
    ['hours30', 'Horas (30 días)', 'h', true]
  ]]
];

/* Deportes en común: solo se compara lo que hacéis los dos (otro deporte: el mismo) */
export function sharedSports(a = {}, b = {}) {
  const sa = list(a.sports);
  const sb = list(b.sports);
  return sa.filter((k) => sb.includes(k) && (k !== 'other' || (a.otherKey && a.otherKey === b.otherKey)));
}

/* La comparación entera: secciones de lo que compartís, con quién gana cada fila */
export function compare(a = {}, b = {}) {
  const shared = sharedSports(a, b);
  if (!shared.length || !a.general || !b.general) return { shared, sections: [], lifts: [], wins: 0, losses: 0 };
  const sections = SECTIONS.filter(([id]) => id === 'general' || shared.includes(id))
    .map(([id, title, rows]) => ({
      id,
      title,
      rows: rows
        .map(([k, label, unit, higher]) => ({ k, label, unit, a: a[id]?.[k] ?? null, b: b[id]?.[k] ?? null, w: winner(a[id]?.[k] ?? null, b[id]?.[k] ?? null, higher) }))
        .filter((r) => r.a || r.b)
    }))
    .filter((x) => x.rows.length);
  const lifts = shared.includes('gym') ? sharedLifts(a.lifts, b.lifts) : [];
  const all = [...sections.flatMap((x) => x.rows.map((r) => r.w)), ...lifts.map((l) => Math.sign(l.mine - l.theirs))];
  return { shared, sections, lifts, wins: all.filter((x) => x === 1).length, losses: all.filter((x) => x === -1).length };
}

/* Minutos decimales → «24:35» o «1:02:10» */
export function fmtMinutes(min) {
  if (min == null) return '—';
  const s = Math.round(min * 60);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/* Quién gana una fila: 1 tú, -1 tu amigo, 0 empate o sin datos */
export function winner(mine, theirs, higher) {
  if (mine == null || theirs == null || mine === theirs) return 0;
  if (!mine && !theirs) return 0;
  return (higher ? mine > theirs : mine < theirs) ? 1 : -1;
}

/* Ejercicios que tenéis los dos, con vuestro 1RM estimado */
export function sharedLifts(a = {}, b = {}) {
  return Object.keys(a)
    .filter((k) => b[k] != null)
    .map((k) => ({ n: k, mine: a[k], theirs: b[k] }))
    .sort((x, y) => Math.max(y.mine, y.theirs) - Math.max(x.mine, x.theirs));
}
