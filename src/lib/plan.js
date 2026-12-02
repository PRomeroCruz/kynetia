import { DELOAD, LEGACY_ROUTINES, PHASES, ROUTINES, RUNS, SWIM } from '../data/plan.js';
import { EVENT, addDays, setEvent, weekStart } from './dates.js';

const GENERIC_TIPS = {
  'Específico Hyrox': 'Llega la parte específica: series a ritmo de carrera y la tirada larga cada vez más larga. En el gimnasio, una serie menos por ejercicio.',
  Construcción: 'Pasas de 5 a 8-10 km. Una carrera con cambios de ritmo y otra larga y suave cada semana.'
};

/* Fase de una semana. Si no preparas un HYROX, los nombres y consejos son de carrera */
export function phaseOf(w) {
  const p = PHASES.find((x) => w >= x.a && w <= x.b) || null;
  if (!p || EVENT.tipo === 'hyrox' || (EVENT.tipo === 'ninguna' && active.hyrox)) return p;
  const n = p.n === 'Específico Hyrox' ? 'Específico' : p.n === 'Semana de carrera' && !EVENT.real ? 'Semana suave' : p.n;
  return { ...p, n, tip: GENERIC_TIPS[p.n] || p.tip };
}

/* =========================================================
   Plan semanal
   Plantilla de 7 días: { gym: código de rutina | null,
   run: 'a' | 'b' | 'sat' | null, swim: bool }.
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
let active = { routines: ROUTINES, template: DEFAULT_TEMPLATE, hyrox: true, swaps: {} };

export function setActivePlan(state) {
  const p = state?.plan;
  setEvent(state?.settings?.evento);
  const tipo = state?.settings?.evento?.tipo || 'hyrox';
  active = {
    routines: p?.routines || ROUTINES,
    template: p?.template || DEFAULT_TEMPLATE,
    // Rondas Hyrox solo si preparas un HYROX (o si sin prueba lo eliges en tu plan)
    hyrox: tipo === 'hyrox' || (tipo === 'ninguna' && (p ? p.config?.hyrox !== false : true)),
    tipo,
    swaps: state?.daySwaps || {}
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

const RUN_SLOT = { a: 0, b: 1 };

/* Lo que toca según la plantilla, sin tener en cuenta los días cambiados */
function basePlan(w, dw) {
  const out = { gym: null, run: null, swim: null, note: '' };
  if (w < 1 || w > 20) return out;
  const runs = RUNS[w];

  // Semana de la carrera: casi todo descanso
  if (w === 20) {
    const first = active.template.findIndex((t) => t.gym);
    if (dw === first) {
      out.gym = active.template[first].gym;
      out.note = 'Muy ligero: la mitad de series y sin ir al fallo.';
    }
    if (dw === 1) out.run = runText(runs[0]);
    if (dw === 4) out.run = runText(runs[2]);
    if (!out.gym && !out.run) out.note = 'Descanso activo y movilidad.';
    return out;
  }

  const t = active.template[dw] || {};
  out.gym = t.gym || null;
  if (t.swim) out.swim = SWIM;
  if (t.run === 'a' || t.run === 'b') out.run = runText(runs[RUN_SLOT[t.run]]);
  if (t.run === 'sat') {
    if (active.hyrox && runs[2]) {
      out.run = runText(runs[2]);
      if (out.gym && routine(out.gym)?.hyrox) {
        out.gym = null;
        out.note = 'Las rondas de carrera + estación sustituyen a la rutina Hyrox.';
      }
    } else out.run = runText(runs[3]);
  }
  if (!out.gym && !out.run && !out.swim) out.note = 'Descanso';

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
