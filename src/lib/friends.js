import { addDays, today } from './dates.js';
import { e1rm, exInfo, sessionVolume } from './training.js';
import { streaks } from './mission.js';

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

export function friendStats(raw = {}, d = today()) {
  const state = { workouts: [], runs: [], rides: [], swims: [], activities: [], habits: {}, food: {}, body: [], ...raw };
  const from = addDays(d, -29);
  const last30 = (xs) => list(xs).filter((x) => x?.d >= from && x.d <= d);
  const workouts = list(state.workouts);
  const runs = list(state.runs).filter((r) => r && Number(r.km) > 0);

  // Mejores marcas de fuerza (1RM estimado) por ejercicio
  const lifts = {};
  workouts.forEach((w) =>
    list(w?.ex).forEach((x) => {
      if (!x?.n || exInfo(x.n).unit !== 'kg') return;
      list(x.sets).forEach((s) => {
        const v = e1rm(Number(s?.kg), Number(s?.r));
        if (v && (!lifts[x.n] || v > lifts[x.n])) lifts[x.n] = Math.round(v * 10) / 10;
      });
    })
  );

  let streak = 0;
  try {
    streak = streaks(state).current;
  } catch {
    streak = 0;
  }

  return {
    sessions30: last30(workouts).length + last30(runs).length + last30(state.rides).length + last30(state.swims).length + last30(state.activities).length,
    tonnes30: r1(last30(workouts).reduce((a, w) => a + sessionVolume(w), 0) / 1000),
    km30: r1(last30(runs).reduce((a, r) => a + Number(r.km || 0), 0)),
    bikeKm30: r1(last30(state.rides).reduce((a, r) => a + Number(r.km || 0), 0)),
    swimM30: Math.round(last30(state.swims).reduce((a, r) => a + Number(r.m || 0), 0)),
    longestRun: runs.length ? r1(Math.max(...runs.map((r) => Number(r.km)))) : null,
    best5k: bestFor(runs, 5),
    best10k: bestFor(runs, 10),
    streak,
    lifts
  };
}

/* Filas de la comparación: [clave, etiqueta, unidad, ¿más es mejor?] */
export const COMPARE_ROWS = [
  ['sessions30', 'Sesiones (30 días)', '', true],
  ['streak', 'Racha actual', 'días', true],
  ['tonnes30', 'Toneladas levantadas (30 días)', 't', true],
  ['km30', 'Km corridos (30 días)', 'km', true],
  ['best5k', 'Mejor 5 km', 'time', false],
  ['best10k', 'Mejor 10 km', 'time', false],
  ['longestRun', 'Carrera más larga', 'km', true],
  ['bikeKm30', 'Km en bici (30 días)', 'km', true],
  ['swimM30', 'Metros nadando (30 días)', 'm', true]
];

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
