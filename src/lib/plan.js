import { DELOAD, LEGACY_ROUTINES, PHASES, ROUTINES, RUNS } from '../data/plan.js';
import { swimLevel, swimSession } from './swim.js';
import { EVENT, addDays, setEvent, weekStart } from './dates.js';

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
export function phaseOf(w) {
  const p = PHASES.find((x) => w >= x.a && w <= x.b) || null;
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
    swimFocus: state?.settings?.swimFocus || ''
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
export const SPORTS = { gym: 'Gimnasio', run: 'Correr', bike: 'Ciclismo', swim: 'Natación', hyrox: 'HYROX' };
export function sportsOf(state) {
  const chosen = state?.settings?.deportes;
  if (Array.isArray(chosen) && chosen.length) return chosen;
  const c = state?.plan?.config;
  if (c) return Object.keys(SPORTS).filter((k) => (k === 'gym' ? c.gym !== false : c[k]));
  return ['gym', 'run', 'hyrox', 'swim']; // plan por defecto
}

/* Lo que toca según la plantilla, sin tener en cuenta los días cambiados */
function basePlan(w, dw) {
  const out = { gym: null, run: null, swim: null, swimK: null, bike: null, note: '' };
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
  if (!out.gym && !out.run && !out.swim && !out.bike) out.note = 'Descanso';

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
  // Antes de empezar: como la semana 1. Después de la prueba: mantenimiento (como la 8)
  if (w < 1) return { ...basePlan(1, dw), note: 'Pretemporada: aún no ha empezado tu plan.' };
  if (w > 20) return { ...basePlan(8, dw), note: 'Mantenimiento: prueba terminada. Crea un plan nuevo con tu próxima prueba.' };
  if (w >= 1 && w <= 20) {
    const other = active.swaps[addDays(weekStart(w), dw)];
    if (other) {
      const odw = (7 + Math.round((new Date(`${other}T12:00`) - new Date(`${weekStart(w)}T12:00`)) / 86400000)) % 7;
      return { ...basePlan(w, odw), moved: true };
    }
  }
  return basePlan(w, dw);
}
