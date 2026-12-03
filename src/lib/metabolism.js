import { activityKcal } from '../data/sports.js';
import { kmPlan } from './plan.js';
import { addDays, diffDays, today, weekOf } from './dates.js';
import { currentWeight, dayFood, dayTotal } from './nutrition.js';

/* =========================================================
   Metabolismo
   1. Estimación con fórmula: basal + actividad diaria (pasos)
      + entrenamiento + digestión, a partir de TUS datos.
   2. Metabolismo real: lo que comes frente a cómo cambia tu
      peso. Si engordas menos de lo que dice la fórmula, tu
      gasto real es mayor (metabolismo acelerado) y la app lo usa.
   ========================================================= */

export const KCAL_PER_KG = 7700; // energía aproximada de 1 kg de peso corporal
export const WINDOW = 21; // días que se analizan
export const MIN_FOOD_DAYS = 10;
export const MIN_WEIGHINS = 4;

export const GOALS = {
  definir: { label: 'Definir', delta: -450, prot: 2.2, rate: [-0.75, -0.35], hint: 'Perder grasa manteniendo el músculo' },
  mantener: { label: 'Mantener', delta: 0, prot: 2, rate: [-0.15, 0.15], hint: 'Recomposición: mismo peso, más músculo' },
  volumen: { label: 'Volumen limpio', delta: 300, prot: 2, rate: [0.2, 0.5], hint: 'Ganar músculo con la mínima grasa' }
};

const goalOf = (s) => GOALS[s.objetivo] || GOALS.volumen;

/* Gasto basal: Katch-McArdle si sabes tu % de grasa, si no Mifflin-St Jeor */
export function bmr({ peso, altura, edad, sexo, grasa }) {
  if (!peso) return null;
  if (grasa) return Math.round(370 + 21.6 * peso * (1 - grasa / 100));
  if (!altura || !edad) return null;
  return Math.round(10 * peso + 6.25 * altura - 5 * edad + (sexo === 'm' ? -161 : 5));
}

const days = (end, n) => Array.from({ length: n }, (_, i) => addDays(end, -i));

/* Media de pasos de los últimos 14 días con dato (si no hay, tu objetivo) */
function avgSteps(state, end) {
  const vals = days(end, 14)
    .map((d) => state.habits[d]?.pasos)
    .filter((x) => x > 0);
  return { value: vals.length >= 3 ? vals.reduce((a, b) => a + b, 0) / vals.length : state.settings.pasosObj, real: vals.length >= 3 };
}

/* Gasto medio diario del entrenamiento (gimnasio, carrera, bici, natación y otros deportes) */
function avgTraining(state, end, peso) {
  const from = addDays(end, -13);
  const inWin = (list = []) => list.filter((x) => x.d >= from && x.d <= end);
  const gym = inWin(state.workouts);
  const runs = inWin(state.runs);
  const rides = inWin(state.rides);
  const swims = inWin(state.swims);
  const acts = inWin(state.activities);
  const k = peso / 80;
  if (gym.length + runs.length + rides.length + swims.length + acts.length >= 3) {
    const gymKcal = gym.reduce((a, w) => a + Math.min(90, (w.dur || 3600) / 60) * 5.5 * k, 0);
    const runKcal = runs.reduce((a, r) => a + (r.km ? r.km * peso : (r.min || 0) * 11 * k), 0);
    // Bici ≈ 8 kcal/min a ritmo medio (o 0,3 kcal por kg y km); natación ≈ 9 kcal/min (o 0,27 kcal por metro a 80 kg)
    const bikeKcal = rides.reduce((a, r) => a + (r.min ? r.min * 8 * k : (r.km || 0) * 0.3 * peso), 0);
    const swimKcal = swims.reduce((a, r) => a + (r.min ? r.min * 9 * k : (r.m || 0) * 0.27 * k), 0);
    const otherKcal = acts.reduce((a, x) => a + activityKcal(x, peso), 0);
    return { value: (gymKcal + runKcal + bikeKcal + swimKcal + otherKcal) / 14, real: true };
  }
  // Sin registros: lo que marca tu plan (sus días de gimnasio + los km de la semana)
  const km = kmPlan(weekOf(end)) ?? 12;
  const gymDays = state.plan?.template ? state.plan.template.filter((t) => t.gym).length : 6;
  const runs0 = state.plan?.template ? state.plan.template.some((t) => t.run) : true;
  return { value: (gymDays * 60 * 5.5 * k + (runs0 ? km * peso : 0)) / 7, real: false };
}

/* Gasto diario estimado con fórmula, desglosado */
export function estimate(state, end = today()) {
  const s = state.settings;
  const peso = currentWeight(state);
  const basal = bmr({ ...s, peso });
  if (!basal) return null;
  const steps = avgSteps(state, end);
  const train = avgTraining(state, end, peso);
  const parts = {
    basal,
    vida: Math.round(basal * 0.15), // moverte por casa, estar de pie…
    pasos: Math.round(steps.value * 0.04 * (peso / 70)),
    entreno: Math.round(train.value)
  };
  const sub = parts.basal + parts.vida + parts.pasos + parts.entreno;
  parts.digestion = Math.round(sub * 0.1);
  return { parts, total: sub + parts.digestion, steps, train, peso };
}

/* Pendiente de una recta por mínimos cuadrados (kg por día) */
function slope(points) {
  const n = points.length;
  const mx = points.reduce((a, p) => a + p.x, 0) / n;
  const my = points.reduce((a, p) => a + p.y, 0) / n;
  const num = points.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0);
  const den = points.reduce((a, p) => a + (p.x - mx) ** 2, 0);
  return den ? num / den : 0;
}

/* Pesos ordenados por fecha */
export const weights = (state) =>
  state.body.filter((b) => b.peso != null).sort((a, b) => (a.d < b.d ? -1 : 1));

/* Media móvil de 7 días (tendencia), para la gráfica */
export function trend(list) {
  return list.map((p) => {
    const win = list.filter((q) => q.d <= p.d && diffDays(q.d, p.d) < 7);
    return { d: p.d, peso: p.peso, media: win.reduce((a, q) => a + q.peso, 0) / win.length };
  });
}

/* Metabolismo real con los últimos 21 días */
export function realTdee(state, end = today()) {
  const from = addDays(end, -(WINDOW - 1));
  const foodDays = days(end, WINDOW).filter((d) => dayFood(state, d).length && dayTotal(state, d).k >= 1000);
  const ws = weights(state).filter((w) => w.d >= from && w.d <= end);
  const progress = { foodDays: foodDays.length, weighins: ws.length };
  const span = ws.length ? diffDays(ws[0].d, ws[ws.length - 1].d) : 0;
  if (foodDays.length < MIN_FOOD_DAYS || ws.length < MIN_WEIGHINS || span < 10) return { ready: false, progress };

  const intake = foodDays.reduce((a, d) => a + dayTotal(state, d).k, 0) / foodDays.length;
  const kgDay = slope(ws.map((w) => ({ x: diffDays(from, w.d), y: w.peso })));
  const tdee = Math.round(intake - kgDay * KCAL_PER_KG);
  const peso = currentWeight(state);
  return {
    ready: true,
    progress,
    intake: Math.round(intake),
    kgWeek: kgDay * 7,
    pctWeek: ((kgDay * 7) / peso) * 100,
    tdee,
    // Cuanto más datos, más peso tiene el dato real frente a la fórmula
    confidence: Math.min(1, (foodDays.length / WINDOW) * 0.6 + (ws.length / 9) * 0.4)
  };
}

/* Consejo semanal según el ritmo de cambio de peso */
export function advice(state, real) {
  if (!real?.ready) return null;
  const g = goalOf(state.settings);
  const [lo, hi] = g.rate;
  const pct = real.pctWeek;
  const txt = pct.toLocaleString('es-ES', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  if (pct < lo) {
    const add = state.settings.objetivo === 'definir' ? 100 : 150;
    return { tone: 'up', text: `Vas por debajo del ritmo (${txt} % a la semana). Sube unas ${add} kcal al día: un vaso más de leche o media ración más de arroz.` };
  }
  if (pct > hi) {
    return { tone: 'down', text: `Vas más rápido de lo ideal (${txt} % a la semana). Baja unas 150 kcal al día para que no sea grasa.` };
  }
  return { tone: 'ok', text: `Ritmo perfecto: ${txt} % de tu peso a la semana. Sigue igual.` };
}

/* Objetivos diarios de calorías y macros que usa toda la app */
export function targets(state) {
  const peso = currentWeight(state);
  if (!peso) return null;
  const g = goalOf(state.settings);
  const est = estimate(state);
  let tdee = est ? est.total : peso * 38; // sin datos del perfil: aproximación por kg
  let source = est ? 'formula' : 'peso';
  const real = realTdee(state);
  if (real.ready) {
    tdee = Math.round(real.tdee * real.confidence + tdee * (1 - real.confidence));
    source = 'real';
  }
  const k = Math.round((tdee + g.delta) / 50) * 50;
  const p = Math.round(peso * g.prot);
  const f = Math.round(peso * 0.9);
  return { k, p, f, c: Math.max(0, Math.round((k - p * 4 - f * 9) / 4)), tdee: Math.round(tdee), source };
}
