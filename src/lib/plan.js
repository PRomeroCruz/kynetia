import { DELOAD, LEGACY_ROUTINES, PHASES, ROUTINES, RUNS, SWIM } from '../data/plan.js';

export const phaseOf = (w) => PHASES.find((p) => w >= p.a && w <= p.b) || null;

/**
 * Qué toca un día concreto del plan (lunes a sábado; domingo descanso).
 *   Lun  Torso 1 + carrera suave      Jue  Pierna 2 + natación suave
 *   Mar  Pierna 1                     Vie  Torso 3 + carrera de calidad
 *   Mié  Torso 2 + carrera larga      Sáb  Hyrox (estaciones o rondas)
 * @param {number} w semana (1-20)
 * @param {number} dw día de la semana (0 = lunes)
 * @returns {{gym: string|null, run: string|null, swim: string|null, note: string}}
 */
export function dayPlan(w, dw) {
  const out = { gym: null, run: null, swim: null, note: '' };
  if (w < 1 || w > 20) return out;
  const runs = RUNS[w];

  // Semana de la carrera
  if (w === 20) {
    if (dw === 0) out.gym = 'T1';
    if (dw === 1) out.run = runs[0];
    if (dw === 4) out.run = runs[2];
    out.note = dw === 0 ? 'Torso ligero: la mitad de series y sin ir al fallo.' : dw === 4 ? '' : 'Descanso activo y movilidad.';
    return out;
  }

  if (dw === 0) {
    out.gym = 'T1';
    out.run = runs[0];
  }
  if (dw === 1) out.gym = 'P1';
  if (dw === 2) {
    out.gym = 'T2';
    out.run = runs[3];
  }
  if (dw === 3) {
    out.gym = 'P2';
    out.swim = SWIM;
  }
  if (dw === 4) {
    out.gym = 'T3';
    out.run = runs[1];
  }
  if (dw === 5) {
    if (runs[2]) {
      out.run = runs[2];
      out.note = 'Las rondas de carrera + estación sustituyen a la rutina Hyrox.';
    } else out.gym = 'HX';
  }
  if (dw === 6) out.note = 'Descanso';

  if (DELOAD.includes(w) && out.gym) out.note = 'Semana de descarga: una serie menos por ejercicio.';
  else if (w >= 13 && w <= 19 && out.gym) out.note = 'Fase específica: una serie menos por ejercicio.';
  return out;
}

export const routineName = (code) => ROUTINES[code]?.n ?? LEGACY_ROUTINES[code]?.n ?? '';
