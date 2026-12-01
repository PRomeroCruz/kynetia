import { EXERCISES } from '../data/exercises.js';
import { STATIONS } from '../data/hyrox.js';

/* ---------- Formatos ---------- */
export const nf = (n) => (Math.round(n * 10) / 10).toLocaleString('es-ES');

export const mmss = (sec) => {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const x = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`;
};

/* "4:30" o "1:35:00" → segundos */
export const parseTime = (v) => {
  const parts = String(v || '').trim().split(':').map(Number);
  if (!parts.length || parts.some((p) => !Number.isFinite(p))) return null;
  return parts.reduce((a, b) => a * 60 + b, 0) || null;
};

export const toNum = (v) => {
  if (v === '' || v == null) return null;
  const n = parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

export const pace = (km, min) => {
  if (!km || !min) return '';
  const p = min / km;
  let m = Math.floor(p);
  let s = Math.round((p - m) * 60);
  if (s === 60) {
    m += 1;
    s = 0;
  }
  return `${m}:${String(s).padStart(2, '0')} /km`;
};

/* ---------- Ejercicios ---------- */
const DEFAULT_INFO = ['curl', null, [], 90, 2.5, 'kg', [], [], []];

/* Ejercicios creados por el usuario. El store los registra aquí cada vez que cambian,
   para que exInfo() funcione igual con los de la biblioteca y con los propios. */
let customExercises = [];
export const registerCustomExercises = (list) => {
  customExercises = list || [];
};

export const allExerciseNames = () => [...Object.keys(EXERCISES), ...customExercises.map((c) => c.n)];

export const isCustom = (name) => !EXERCISES[name] && customExercises.some((c) => c.n === name);

/** Datos de un ejercicio: { rest, inc, unit, muscles, steps, keys, errors, custom } */
export function exInfo(name) {
  const c = !EXERCISES[name] && customExercises.find((x) => x.n === name);
  if (c) {
    return { pattern: null, equip: null, muscles: c.m || [], rest: c.rest || 90, inc: 2.5, unit: c.u || 'kg', steps: c.steps || [], keys: [], errors: [], custom: true };
  }
  const e = EXERCISES[name] || DEFAULT_INFO;
  return { pattern: e[0], equip: e[1], muscles: e[2], rest: e[3], inc: e[4], unit: e[5], steps: e[6], keys: e[7], errors: e[8], custom: false };
}

/* 1RM estimado con la fórmula de Epley (máximo 12 repeticiones) */
export const e1rm = (kg, reps) => (kg && reps ? kg * (1 + Math.min(reps, 12) / 30) : 0);

/* "6-8" → [6, 8]; "10" → [10, 10]; "20 m" → null */
export const repRange = (t) => {
  const m = String(t || '').match(/^(\d+)(?:-(\d+))?$/);
  return m ? [Number(m[1]), Number(m[2] || m[1])] : null;
};

const doneSets = (ex) => ex.sets.filter((s) => s.r > 0);

/* Última vez que se hizo un ejercicio (antes de una fecha, si se indica) */
export function lastExercise(workouts, name, before) {
  const list = [...workouts].filter((w) => !before || w.d < before).sort((a, b) => (a.d < b.d ? 1 : -1));
  for (const w of list) {
    const ex = w.ex.find((x) => x.n === name && doneSets(x).length);
    if (ex) return { d: w.d, sets: doneSets(ex) };
  }
  return null;
}

/* Mejor serie de la historia de un ejercicio (por 1RM estimado) */
export function bestExercise(workouts, name) {
  let best = null;
  workouts.forEach((w) =>
    w.ex
      .filter((x) => x.n === name)
      .forEach((x) =>
        x.sets.forEach((s) => {
          const v = e1rm(s.kg, s.r);
          if (v && (!best || v > best.v)) best = { v, kg: s.kg, r: s.r, d: w.d };
        })
      )
  );
  return best;
}

/**
 * Sugerencia de progresión (doble progresión):
 * si llegaste al tope de repeticiones en las series con más peso, sube.
 */
export function suggest(workouts, name, target) {
  const info = exInfo(name);
  if (info.unit !== 'kg') return null;
  const range = repRange(target);
  const last = lastExercise(workouts, name);
  if (!last) {
    return {
      kg: null,
      text: range ? `Primera vez: elige un peso con el que llegues a ${range[1]} reps dejando 1-2 en recámara.` : ''
    };
  }
  const kg = Math.max(...last.sets.map((s) => s.kg || 0));
  if (!range || !kg) return { kg, text: `Última vez: ${nf(kg)} kg` };
  const top = last.sets.filter((s) => (s.kg || 0) === kg);
  if (top.every((s) => s.r >= range[1]) && top.length >= Math.min(2, last.sets.length)) {
    return { kg: kg + info.inc, up: true, text: `Llegaste a ${range[1]} reps: sube a ${nf(kg + info.inc)} kg` };
  }
  if (top.some((s) => s.r < range[0])) return { kg, text: `Mantén ${nf(kg)} kg hasta llegar a ${range[0]} reps en todas` };
  return { kg, text: `Mantén ${nf(kg)} kg e intenta 1 rep más` };
}

export const sessionVolume = (w) =>
  w.ex.reduce((a, x) => a + (exInfo(x.n).unit === 'kg' ? x.sets.reduce((b, s) => b + (s.kg || 0) * (s.r || 0), 0) : 0), 0);

export const sessionSets = (w) => w.ex.reduce((a, x) => a + doneSets(x).length, 0);

/* ---------- Hyrox ---------- */
export function hyroxBest(tests) {
  const best = {};
  tests.forEach((t) => {
    if (!best[t.st] || t.sec < best[t.st].sec) best[t.st] = t;
  });
  return best;
}

/* Estimación: mejores estaciones + 8 km al mejor ritmo con un 15 % de fatiga + 30 s por transición */
export function hyroxEstimate(tests) {
  const best = hyroxBest(tests);
  const missing = STATIONS.filter(([id]) => !best[id]).map(([, n]) => n);
  if (missing.length) return { missing };
  const stations = STATIONS.filter(([id]) => id !== 'run').reduce((a, [id]) => a + best[id].sec, 0);
  return { total: stations + best.run.sec * 8 * 1.15 + 8 * 30 };
}
