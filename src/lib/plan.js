import { DELOAD, PHASES, ROUTINES, RUNS } from '../data/plan.js';

export const phaseOf = (w) => PHASES.find((p) => w >= p.a && w <= p.b) || null;

/**
 * Qué toca un día concreto del plan.
 * @param {number} w semana (1-20)
 * @param {number} dw día de la semana (0 = lunes)
 * @returns {{gym: string|null, run: string|null, note: string}}
 */
export function dayPlan(w, dw) {
  const out = { gym: null, run: null, note: '' };
  if (w < 1 || w > 20) return out;
  const runs = RUNS[w];

  // Semana de la carrera
  if (w === 20) {
    if (dw === 1) out.run = runs[0];
    if (dw === 4) out.run = runs[2];
    if (dw === 0) out.note = 'Gimnasio ligero opcional (torso)';
    else if (dw !== 1 && dw !== 4) out.note = 'Descanso activo y movilidad';
    return out;
  }

  if (dw === 0) out.gym = 'A';
  if (dw === 1) {
    out.run = runs[0];
    out.gym = 'B';
  }
  if (dw === 2) out.gym = 'C';
  if (dw === 3) {
    out.run = runs[1];
    out.gym = 'D';
  }
  if (dw === 4) {
    if (runs[2]) {
      out.run = runs[2];
      out.note = 'Las rondas sustituyen a la rutina E. Hoy nada de pierna.';
    } else out.gym = 'E';
  }
  if (dw === 5) out.run = runs[3];
  if (dw === 6) out.note = 'Descanso';

  if (DELOAD.includes(w) && out.gym) out.note = 'Semana de descarga: una serie menos por ejercicio.';
  else if (w >= 13 && w <= 19 && out.gym) out.note = 'Fase específica: una serie menos por ejercicio.';
  return out;
}

export const routineName = (code) => ROUTINES[code]?.n ?? '';
