import { HYROX_DATE, PLAN_START, diffDays, today } from './dates.js';
import { routineOf } from './workout.js';
import { e1rm, exInfo, nf, pace, sessionVolume } from './training.js';
import { STATIONS } from '../data/hyrox.js';

/* =========================================================
   Resumen del perfil: estadísticas, marcas y actividad
   ========================================================= */

/* Progreso de tu plan (0-1): desde tu semana 1 hasta la prueba */
export function planProgress(d = today()) {
  const total = diffDays(PLAN_START, HYROX_DATE);
  return Math.max(0, Math.min(1, diffDays(PLAN_START, d) / total));
}

/* Toneladas levantadas en total */
export const totalTonnes = (state) => state.workouts.reduce((a, w) => a + sessionVolume(w), 0) / 1000;

/* Las mejores marcas de fuerza (1RM estimado), de mayor a menor */
export function topLifts(state, n = 5) {
  const best = {};
  state.workouts.forEach((w) =>
    w.ex.forEach((x) => {
      if (exInfo(x.n).unit !== 'kg') return;
      x.sets.forEach((s) => {
        const v = e1rm(s.kg, s.r);
        if (v && (!best[x.n] || v > best[x.n].v)) best[x.n] = { n: x.n, v, kg: s.kg, r: s.r, d: w.d };
      });
    })
  );
  return Object.values(best)
    .sort((a, b) => b.v - a.v)
    .slice(0, n);
}

/* Marcas de carrera */
export function runRecords(state) {
  const runs = state.runs.filter((r) => r.km);
  if (!runs.length) return null;
  const longest = runs.reduce((a, r) => (r.km > a.km ? r : a));
  const timed = runs.filter((r) => r.min && r.km >= 1);
  const fastest = timed.length ? timed.reduce((a, r) => (r.min / r.km < a.min / a.km ? r : a)) : null;
  return { longest, fastest };
}

const stationName = (id) => STATIONS.find(([k]) => k === id)?.[1] ?? id;

/* Últimas cosas apuntadas, mezcladas por fecha */
export function recentActivity(state, n = 6) {
  const items = [
    ...state.workouts.map((w) => ({
      d: w.d,
      ts: w.ts || 0,
      icon: 'pesa',
      title: routineOf(w.rut, state.customRoutines).n,
      detail: `${w.ex.length} ejercicios${w.dur ? ` · ${Math.round(w.dur / 60)} min` : ''}`
    })),
    ...state.runs.map((r) => ({
      d: r.d,
      ts: 0,
      icon: 'ruta',
      title: `Carrera${r.t ? ` ${r.t.toLowerCase()}` : ''}`,
      detail: [r.km && `${nf(r.km)} km`, r.min && `${r.min} min`, pace(r.km, r.min)].filter(Boolean).join(' · ')
    })),
    ...state.body
      .filter((b) => b.peso != null)
      .map((b) => ({ d: b.d, ts: 0, icon: 'balanza', title: 'Pesaje', detail: `${nf(b.peso)} kg` })),
    ...(state.swims || []).map((s) => ({ d: s.d, ts: 0, icon: 'gota', title: `Natación · ${s.t || ''}`, detail: [s.m && `${nf(s.m)} m`, s.min && `${nf(s.min)} min`].filter(Boolean).join(' · ') })),
    ...state.hyroxTests.map((t) => ({ d: t.d, ts: 0, icon: 'cronometro', title: 'Test Hyrox', detail: stationName(t.st) })),
    ...state.hyroxSims.map((t) => ({ d: t.d, ts: 0, icon: 'trofeo', title: 'Simulación Hyrox', detail: 'Carrera completa' }))
  ];
  return items.sort((a, b) => (a.d === b.d ? b.ts - a.ts : a.d < b.d ? 1 : -1)).slice(0, n);
}

/* Tamaño de los datos guardados en el navegador */
export function storageSize() {
  try {
    const raw = localStorage.getItem('kynetia-data') || '';
    return new Blob([raw]).size;
  } catch {
    return 0;
  }
}
