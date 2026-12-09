import { otherName } from '../data/sports.js';
import { dayPlan, routine, routineName } from './plan.js';
import { addDays, dowOf, today, weekOf } from './dates.js';
import { dayTotal } from './nutrition.js';
import { targets } from './metabolism.js';

const WEIGH_DAYS = [0, 2, 4]; // lunes, miércoles y viernes

export const habitOf = (state, d) => state.habits[d] || {};

const fmt = (n) => Number(n).toLocaleString('es-ES');

/**
 * Lista de tareas de la misión de un día, con si están hechas.
 * Gimnasio y carrera cuentan como hechos si hay una sesión registrada
 * ese día (fase 4) o si se han marcado a mano.
 */
export function dayItems(state, d) {
  const w = weekOf(d);
  const dw = dowOf(d);
  const plan = dayPlan(w, dw);
  const h = habitOf(state, d);
  const s = state.settings;
  const items = [];

  if (plan.gym) {
    const done = state.workouts.some((x) => x.d === d);
    items.push({
      key: 'gym',
      label: `Gimnasio · ${plan.gym} ${routineName(plan.gym)}`,
      detail: `${routine(plan.gym)?.ex.length ?? 0} ejercicios`,
      done
    });
  }
  if (plan.run && plan.run !== 'Descanso' && plan.run !== '—') {
    const done = state.runs.some((x) => x.d === d);
    items.push({ key: 'run', label: 'Carrera', detail: plan.run, done });
  }
  if (plan.bike) items.push({ key: 'bike', label: 'Bici', detail: plan.bike, done: (state.rides || []).some((x) => x.d === d) });
  if (plan.other) items.push({ key: 'other', label: otherName(plan.otherKey), detail: plan.other.split(' · ')[1] || plan.other, done: (state.activities || []).some((x) => x.d === d) });
  if (plan.swim) items.push({ key: 'swim', label: 'Natación', detail: plan.swim.replace('Natación ', ''), done: (state.swims || []).some((x) => x.d === d) });
  // Lo que no quieras contar (pasos, agua, sueño, peso, creatina) se quita en Perfil → Preferencias
  if (s.pasos !== false) items.push({
    key: 'pasos',
    label: 'Pasos',
    detail: `${fmt(h.pasos || 0)} / ${fmt(s.pasosObj)}`,
    done: (h.pasos || 0) >= s.pasosObj
  });
  if (s.agua !== false) items.push({
    key: 'agua',
    label: 'Agua',
    detail: `${h.agua || 0} / ${s.aguaObj} vasos`,
    done: (h.agua || 0) >= s.aguaObj
  });
  if (s.sueno !== false) items.push({
    key: 'sueno',
    label: 'Sueño',
    detail: `${h.sueno != null ? fmt(h.sueno) : '—'} / ${fmt(s.suenoObj)} h`,
    // Se apunta una vez y queda registrado: cuenta como hecho aunque no llegues a tu objetivo de horas
    done: h.sueno != null
  });
  if (s.creatina !== false) items.push({ key: 'crea', label: 'Creatina', detail: '3-5 g', done: !!h.crea });
  const t = targets(state);
  // Comida: una sola línea con calorías y proteína (cumplida si llegas a las dos)
  if (t && s.comida !== false) {
    const tot = dayTotal(state, d);
    items.push({
      key: 'comida',
      label: 'Comida',
      detail: `${fmt(Math.round(tot.k))} / ${fmt(t.k)} kcal · ${Math.round(tot.p)} / ${t.p} g de proteína`,
      // Cumplida al llegar a tus calorías y tu proteína (si te pasas, sigue contando; se avisa en el texto)
      done: tot.p >= t.p * 0.9 && tot.k >= t.k * 0.9,
      over: tot.k > t.k * 1.15 ? Math.round(tot.k - t.k) : 0
    });
  }
  if (s.peso !== false && WEIGH_DAYS.includes(dw)) {
    const done = state.body.some((b) => b.d === d && b.peso != null);
    items.push({ key: 'peso', label: 'Pesarte', detail: 'Lunes, miércoles y viernes', done });
  }
  return items;
}

export function dayScore(state, d) {
  const items = dayItems(state, d);
  return items.length ? items.filter((i) => i.done).length / items.length : 0;
}

/* ¿Hay algo apuntado ese día? (para no contar días en los que aún no se usaba la app) */
export function hasData(state, d) {
  return (
    Object.keys(habitOf(state, d)).length > 0 ||
    (state.food[d] || []).length > 0 ||
    state.body.some((b) => b.d === d) ||
    state.workouts.some((x) => x.d === d) ||
    state.runs.some((x) => x.d === d) ||
    (state.swims || []).some((x) => x.d === d)
  );
}

/* Racha: días seguidos con la misión al 80 % o más */
export function streaks(state) {
  const dates = [
    ...Object.keys(state.habits),
    ...Object.keys(state.food),
    ...state.body.map((b) => b.d),
    ...state.workouts.map((x) => x.d),
    ...state.runs.map((x) => x.d)
  ].sort();
  if (!dates.length) return { current: 0, best: 0 };
  const end = today();
  let run = 0;
  let best = 0;
  for (let d = dates[0]; d <= end; d = addDays(d, 1)) {
    if (dayScore(state, d) >= 0.8) {
      run += 1;
      best = Math.max(best, run);
    } else if (d !== end) run = 0; // hoy aún se puede completar
  }
  return { current: run, best };
}

