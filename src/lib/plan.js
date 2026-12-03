import { otherName, otherSession } from '../data/sports.js';
import { DELOAD, KM_PLAN, LEGACY_ROUTINES, PHASES, ROUTINES, RUNS } from '../data/plan.js';
import { swimLevel, swimSession } from './swim.js';
import { EVENT, OFFSET, TOTAL, addDays, progWeek, setEvent, weekStart } from './dates.js';

/* Consejo de cada fase según el deporte principal del usuario (HYROX > carrera > bici > natación > gimnasio) */
const TIPS = {
  hyrox: null, // los de data/plan.js
  run: {
    Base: 'Construye el motor: corre casi siempre a ritmo de poder hablar y suma kilómetros poco a poco.',
    Construcción: 'Sube la tirada larga semana a semana y mete una sesión con cambios de ritmo.',
    'Específico Hyrox': 'Parte específica: series a ritmo de carrera y la tirada larga cada vez más larga.',
    Afinar: 'Mitad de volumen y algo de ritmo. Duerme mucho y come bien de hidratos.',
    'Semana de carrera': 'Nada nuevo esta semana. Rodajes cortos, revisa el material y disfruta.'
  },
  bike: {
    Base: 'Muchas horas suaves: pedalea a ritmo de poder hablar y cuida la cadencia (80-90 rpm).',
    Construcción: 'Las salidas largas crecen y los intervalos se alargan. Come y bebe sobre la bici.',
    'Específico Hyrox': 'Bloques al ritmo de tu objetivo dentro de la salida larga. Prueba lo que comerás ese día.',
    Afinar: 'Menos horas y algún cambio de ritmo corto. Revisa la bici y descansa.',
    'Semana de carrera': 'Salidas cortas para soltar piernas. Nada nuevo: ni material ni comida.'
  },
  swim: {
    Base: 'Técnica primero: ejercicios de técnica en cada sesión y nado suave, alargando la brazada.',
    Construcción: 'Más metros y series cortas con poco descanso. Mantén la técnica cuando te canses.',
    'Específico Hyrox': 'Series a tu ritmo objetivo y nado continuo largo. Practica respirar a los dos lados.',
    Afinar: 'Menos metros y algo de velocidad. Llega fresco.',
    'Semana de carrera': 'Sesiones cortas y suaves. Revisa gafas y bañador: nada nuevo.'
  },
  gym: {
    Base: 'Aprende bien cada ejercicio y suma repeticiones cada semana antes de subir peso.',
    Construcción: 'Cuando llegues al tope de repeticiones, sube peso. Apunta cada serie.',
    'Específico Hyrox': 'Bloque de fuerza: menos repeticiones, más peso y descansos más largos en los básicos.',
    Afinar: 'Una serie menos por ejercicio y sin llegar al fallo: deja que el cuerpo asimile.',
    'Semana de carrera': 'Semana suave: la mitad de series. Te prepara para el siguiente ciclo.'
  }
};
const PHASE_NAME = {
  run: { 'Específico Hyrox': 'Específico' },
  bike: { 'Específico Hyrox': 'Específico' },
  swim: { 'Específico Hyrox': 'Específico' },
  gym: { 'Específico Hyrox': 'Fuerza', 'Semana de carrera': 'Descarga' }
};

/* Deporte principal del plan activo */
const mainSport = () => (active.hyrox ? 'hyrox' : ['run', 'bike', 'swim', 'gym'].find((k) => active.sports.includes(k)) || 'gym');

/* Fase de una semana, con nombre y consejo de tu deporte principal */
/* ¿Semana de descarga? y kilómetros previstos (con el plan comprimido si es corto) */
export const isDeload = (w) => DELOAD.includes(progWeek(w));
export const kmPlan = (w) => KM_PLAN[Math.min(20, Math.max(1, progWeek(w)))] ?? null;

export function phaseOf(w) {
  const pw = progWeek(w);
  const p = PHASES.find((x) => pw >= x.a && pw <= x.b) || null;
  if (!p) return p;
  const sport = mainSport();
  if (sport === 'hyrox') return p;
  let n = PHASE_NAME[sport]?.[p.n] || p.n;
  if (n === 'Semana de carrera' && !EVENT.real) n = 'Semana suave';
  return { ...p, n, tip: TIPS[sport][p.n] || p.tip };
}

/* =========================================================
   Plan semanal
   Plantilla de 7 días: { gym: código de rutina | null,
   run: 'a' | 'b' | 'sat' | null, swim: bool, bike: 'a' | 'b' | 'long' | null }.
   - 'a' y 'b': las dos carreras entre semana del plan de 20 semanas.
   - 'sat': rondas Hyrox (si esa semana las hay) o la carrera larga.
   ========================================================= */
export const DEFAULT_TEMPLATE = [
  { gym: 'P1' },
  { gym: 'T1', run: 'a' },
  { gym: 'T2', swim: true },
  { gym: 'P2' },
  { gym: 'T3', run: 'b' },
  { gym: 'HX', run: 'sat' },
  {}
];

/* Plan activo: el generado por el usuario o el de por defecto, más los días cambiados */
let active = { routines: ROUTINES, template: DEFAULT_TEMPLATE, hyrox: true, swaps: {}, sports: ['gym', 'run', 'hyrox', 'swim'] };

export function setActivePlan(state) {
  const p = state?.plan;
  setEvent(state?.settings?.evento, state?.plan?.created?.slice(0, 10));
  const tipo = state?.settings?.evento?.tipo || 'hyrox';
  active = {
    routines: p?.routines || ROUTINES,
    template: p?.template || DEFAULT_TEMPLATE,
    // Rondas Hyrox solo si preparas un HYROX (o si sin prueba lo eliges en tu plan)
    hyrox: tipo === 'hyrox' || (tipo === 'ninguna' && (p ? p.config?.hyrox !== false : true)),
    tipo,
    swaps: state?.daySwaps || {},
    sports: sportsOf(state),
    swimLevel: swimLevel(state?.swims),
    swimFocus: state?.settings?.swimFocus || '',
    otherSport: p?.config?.otherSport || 'otro'
  };
}

/* Ajusta el texto de una carrera a la prueba del usuario */
function runText(text) {
  if (!text) return text;
  let t = text;
  if (!active.hyrox) t = t.replace(/ritmo Hyrox/g, 'ritmo de carrera');
  // Media maratón: la tirada larga crece hasta unos 18 km
  if (active.tipo === 'media') t = t.replace(/(\d+) km suave/, (_, km) => `${Math.min(18, Math.round(Number(km) * 1.6))} km suave`);
  if (/HYROX MÁLAGA/.test(t)) t = EVENT.real ? EVENT.nombre.toUpperCase() : 'Fin del ciclo: test de 5 km';
  return t;
}

/* Rutinas del plan activo (para listas) */
export const planRoutines = () => active.routines;

/* Una rutina por su código: del plan activo, del plan por defecto o de planes anteriores */
export const routine = (code) => active.routines[code] || ROUTINES[code] || LEGACY_ROUTINES[code] || null;

export const routineName = (code) => routine(code)?.n ?? '';

const RUN_SLOT = { a: 0, b: 1, c: 0, d: 0, e: 0 }; // c, d, e = más rodajes suaves (4-6 días de carrera)

/* Ciclismo por semana: rodaje suave, intervalos y salida larga (progresivos, con descargas) */
export function bikeSession(w, slot) {
  const deload = DELOAD.includes(w);
  const f = deload ? 0.7 : 1;
  if (slot === 'a' || slot === 'c' || slot === 'd' || slot === 'e') return `Rodaje suave ${Math.round((40 + Math.min(w, 16) * 2.5) * f)}' (ritmo de poder hablar)`;
  if (slot === 'b') {
    if (deload) return "Rodaje 45' con 5 × 1' rápido";
    const reps = Math.min(6, 3 + Math.floor(w / 5));
    const mins = w <= 8 ? 4 : w <= 14 ? 6 : 8;
    return `${reps} × ${mins}' fuerte (recupera ${Math.ceil(mins / 2)}')`;
  }
  const m = Math.round(Math.min(240, 75 + w * 8) * f);
  const h = Math.floor(m / 60);
  const mm = Math.round((m % 60) / 5) * 5;
  return `Salida larga ${h} h${mm ? ` ${mm}'` : ''} suave`;
}

/* Deportes de cada usuario: los que eligió, o los de su plan */
export const SPORTS = { gym: 'Gimnasio', run: 'Correr', bike: 'Ciclismo', swim: 'Natación', hyrox: 'HYROX', other: 'Otro deporte' };
export function sportsOf(state) {
  const chosen = state?.settings?.deportes;
  if (Array.isArray(chosen) && chosen.length) return chosen;
  const c = state?.plan?.config;
  if (c) return Object.keys(SPORTS).filter((k) => (k === 'gym' ? c.gym !== false : c[k]));
  return ['gym', 'run', 'hyrox', 'swim']; // plan por defecto
}

/* Lo que toca según la plantilla, sin tener en cuenta los días cambiados */
function basePlan(w, dw) {
  const out = { gym: null, run: null, swim: null, swimK: null, bike: null, other: null, otherKey: null, note: '' };
  if (w < 1 || w > 20) return out;
  const runs = RUNS[w];

  // Semana de la carrera: casi todo descanso
  if (w === 20) {
    const first = active.template.findIndex((t) => t.gym);
    if (dw === first) {
      out.gym = active.template[first].gym;
      out.note = 'Muy ligero: la mitad de series y sin ir al fallo.';
    }
    const hasRun = active.template.some((t) => t.run);
    if (hasRun && dw === 1) out.run = runText(runs[0]);
    if (hasRun && dw === 4) out.run = runText(runs[2]);
    const tb = active.template[dw]?.bike;
    if (tb === 'a') out.bike = "Rodaje suave 40' para soltar piernas";
    if (!out.gym && !out.run && !out.bike) out.note = 'Descanso activo y movilidad.';
    return out;
  }

  const t = active.template[dw] || {};
  out.gym = t.gym || null;
  if (t.swim) {
    out.swimK = t.swim === true ? 1 : ((t.swim - 1) % 3) + 1;
    out.swim = swimSession(w, out.swimK, active.swimLevel, active.swimFocus);
  }
  if (t.bike) out.bike = bikeSession(w, t.bike);
  if (t.other) {
    out.otherKey = t.other;
    out.other = otherSession(t.other);
  }
  if (t.run in RUN_SLOT) out.run = runText(runs[RUN_SLOT[t.run]]);
  if (t.run === 'sat') {
    if (active.hyrox && runs[2]) {
      out.run = runText(runs[2]);
      if (out.gym && routine(out.gym)?.hyrox) {
        out.gym = null;
        out.note = 'Las rondas de carrera + estación sustituyen a la rutina Hyrox.';
      }
    } else out.run = runText(runs[3]);
  }
  if (!out.gym && !out.run && !out.swim && !out.bike && !out.other) out.note = 'Descanso';

  if (DELOAD.includes(w) && out.gym) out.note = 'Semana de descarga: una serie menos por ejercicio.';
  else if (w >= 13 && w <= 19 && out.gym) out.note = 'Fase específica: una serie menos por ejercicio.';
  return out;
}

/**
 * Qué toca un día del plan.
 * @param {number} w semana (1-20)
 * @param {number} dw día de la semana (0 = lunes)
 */
export function dayPlan(w, dw) {
  // Semana del plan base que toca (si tu plan es más corto, comprimido)
  const p = progWeek(w);
  // Antes de empezar: como la semana 1. Después de la prueba: mantenimiento (como la 8)
  if (p < 1) return { ...basePlan(1, dw), note: 'Pretemporada: aún no ha empezado tu plan.' };
  if (p > 20) return { ...basePlan(8, dw), note: 'Mantenimiento: prueba terminada. Crea un plan nuevo con tu próxima prueba.' };
  const other = active.swaps[addDays(weekStart(w), dw)];
  if (other) {
    const odw = (7 + Math.round((new Date(`${other}T12:00`) - new Date(`${weekStart(w)}T12:00`)) / 86400000)) % 7;
    return { ...basePlan(p, odw), moved: true };
  }
  return basePlan(p, dw);
}

/* Las fases de TU plan, en tus semanas (1…TOTAL): [{ i, n, tip, from, to }] */
export function planPhases() {
  const out = [];
  for (let u = 1; u <= TOTAL; u += 1) {
    const w = OFFSET + u;
    const ph = phaseOf(w);
    const i = PHASES.findIndex((x) => x.a <= progWeek(w) && progWeek(w) <= x.b);
    const last = out[out.length - 1];
    if (last && last.i === i) last.to = u;
    else out.push({ i, n: ph?.n || '', tip: ph?.tip || '', from: u, to: u });
  }
  return out;
}

/* Lo que tiene una semana: sesiones de cada deporte y km de carrera previstos */
export function weekSummary(w) {
  const days = Array.from({ length: 7 }, (_, i) => dayPlan(w, i));
  const n = (k) => days.filter((p) => p[k] && p[k] !== 'Descanso' && p[k] !== '—').length;
  const out = { gym: n('gym'), run: n('run'), bike: n('bike'), swim: n('swim'), other: n('other'), km: n('run') ? kmPlan(w) : null };
  out.sessions = out.gym + out.run + out.bike + out.swim + out.other;
  out.rest = days.filter((p) => !p.gym && !(p.run && p.run !== 'Descanso' && p.run !== '—') && !p.bike && !p.swim && !p.other).length;
  return out;
}

/* Texto corto de la semana: «4 sesiones: 2 de gimnasio, 2 de carrera (18 km) · 3 días de descanso» */
export function weekText(w) {
  const s = weekSummary(w);
  const parts = [
    s.gym && `${s.gym} de gimnasio`,
    s.run && `${s.run} de carrera${s.km ? ` (${s.km} km)` : ''}`,
    s.bike && `${s.bike} de bici`,
    s.swim && `${s.swim} de natación`,
    s.other && `${s.other} de ${otherName(active.otherSport).toLowerCase()}`
  ].filter(Boolean);
  return `${s.sessions} ${s.sessions === 1 ? 'sesión' : 'sesiones'}${parts.length ? `: ${parts.join(', ')}` : ''} · ${s.rest} ${s.rest === 1 ? 'día' : 'días'} de descanso`;
}
