import { addDays } from './dates.js';
import { exInfo, lastExercise, suggest } from './training.js';
import { routineOf } from './workout.js';

/* =========================================================
   Preparación del día (0-100): cuánto puedes apretar hoy.
   Sale de cuatro factores, cada uno de 0 a 1:
   - Sueño     (35 %): horas dormidas frente a tu meta.
   - Energía   (30 %): lo que marcas de 1 a 5.
   - Agujetas  (20 %): 1 = ninguna, 5 = muchas.
   - Carga     (15 %): sesiones de los últimos 3 días (más = menos fresco).
   Si falta un dato, cuenta como «normal» (0,6) y se avisa.
   ========================================================= */
const W = { sueno: 0.35, energia: 0.3, agujetas: 0.2, carga: 0.15 };
const clamp = (v) => Math.max(0, Math.min(1, v));

export function readiness(state, d, h = {}) {
  const goal = Number(state.settings?.suenoObj) || 8;
  const from = addDays(d, -3);
  const recent = (list = []) => list.filter((x) => x.d >= from && x.d < d).length;
  const sessions = recent(state.workouts) + recent(state.runs) + recent(state.rides) + recent(state.swims);

  const factors = [
    { key: 'sueno', label: 'Sueño', value: h.sueno != null ? clamp(h.sueno / goal) : null, text: h.sueno != null ? `${String(h.sueno).replace('.', ',')} h` : 'sin apuntar' },
    { key: 'energia', label: 'Energía', value: h.energia != null ? (h.energia - 1) / 4 : null, text: h.energia != null ? `${h.energia} / 5` : 'sin apuntar' },
    { key: 'agujetas', label: 'Agujetas', value: h.agujetas != null ? (5 - h.agujetas) / 4 : null, text: h.agujetas != null ? `${h.agujetas} / 5` : 'sin apuntar' },
    { key: 'carga', label: 'Carga (3 días)', value: clamp(1 - Math.max(0, sessions - 1) * 0.22), text: `${sessions} ${sessions === 1 ? 'sesión' : 'sesiones'}` }
  ].filter((f) => f.key !== 'sueno' || state.settings?.sueno !== false); // si no apuntas el sueño, no cuenta
  const wsum = factors.reduce((a, f) => a + W[f.key], 0);
  const score = Math.round((factors.reduce((a, f) => a + W[f.key] * (f.value ?? 0.6), 0) / wsum) * 100);
  const missing = factors.filter((f) => f.value == null).length;

  const level =
    score >= 80
      ? { tone: 'top', label: 'Listo para apretar', tip: 'Buen día para intentar superar tu última marca.' }
      : score >= 60
        ? { tone: 'ok', label: 'Entreno normal', tip: 'Sigue el plan tal cual y céntrate en la técnica.' }
        : score >= 40
          ? { tone: 'mid', label: 'Ve con cabeza', tip: 'Mantén los pesos de la última vez o quita una serie.' }
          : { tone: 'low', label: 'Prioriza recuperar', tip: 'Sesión suave o movilidad. Hoy gana el descanso.' };

  return { score, factors, missing, ...level };
}

/**
 * La cifra a batir hoy: el primer ejercicio con peso de la rutina que toca,
 * con tu última marca y lo que te propone la progresión.
 */
export function targetOfDay(state, code) {
  if (!code) return null;
  const r = routineOf(code, state.customRoutines || []);
  const first = (r.ex || []).find(([n]) => exInfo(n).unit === 'kg');
  if (!first) return { routine: r.n, count: r.ex?.length || 0 };
  const [name, , reps] = first;
  const last = lastExercise(state.workouts, name);
  const top = last ? last.sets.reduce((b, s) => ((s.kg || 0) > (b.kg || 0) || ((s.kg || 0) === (b.kg || 0) && (s.r || 0) > (b.r || 0)) ? s : b), {}) : null;
  return {
    routine: r.n,
    count: r.ex.length,
    name,
    reps,
    last: top && top.kg ? { kg: top.kg, r: top.r } : null,
    next: suggest(state.workouts, name, reps)
  };
}
