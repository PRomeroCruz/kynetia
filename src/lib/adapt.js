/* =========================================================
   Plan que se reajusta: si esta semana te has saltado una sesión,
   propone moverla a un día libre (hoy o el siguiente sin entreno).
   Usa los mismos «días cambiados» (daySwaps) que el gimnasio.
   ========================================================= */
import { addDays, dowOf, today } from './dates.js';
import { dayItems } from './mission.js';

const SPORTS = ['gym', 'run', 'bike', 'swim', 'other'];
const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

const sessionsOf = (state, day) => dayItems(state, day).filter((i) => SPORTS.includes(i.key));

/* La sesión saltada más reciente de esta semana y el día libre al que moverla (o null) */
export function missedProposal(state, d = today()) {
  const monday = addDays(d, -dowOf(d));
  const dismissed = state.settings?.ajusteVisto || {};
  // Nada de antes de crear tu plan (si lo creaste un miércoles, el lunes no cuenta)
  const created = String(state.plan?.created || '').slice(0, 10);
  const first = created > monday ? created : monday;
  let missed = null;
  for (let p = addDays(d, -1); p >= first; p = addDays(p, -1)) {
    if (dismissed[p]) continue;
    const left = sessionsOf(state, p).filter((i) => !i.done);
    // Si ese día hiciste otra cosa del plan, no se insiste
    if (left.length && !sessionsOf(state, p).some((i) => i.done)) {
      missed = { day: p, items: left };
      break;
    }
  }
  if (!missed) return null;
  // Día libre: hoy o el siguiente de la semana sin nada del plan
  const sunday = addDays(monday, 6);
  for (let t = d; t <= sunday; t = addDays(t, 1)) {
    if (!sessionsOf(state, t).length) {
      return { from: missed.day, to: t, items: missed.items, fromName: DIAS[dowOf(missed.day)], toName: t === d ? 'hoy' : `el ${DIAS[dowOf(t)]}`, toWhere: t === d ? 'a hoy' : `al ${DIAS[dowOf(t)]}` };
    }
  }
  return { from: missed.day, to: null, items: missed.items, fromName: DIAS[dowOf(missed.day)], toName: null };
}

/* Intercambia dos días del plan (igual que tocar dos días en la semana del gimnasio) */
export function swapDays(swaps, a, b) {
  const sw = { ...(swaps || {}) };
  const srcA = sw[a] || a;
  const srcB = sw[b] || b;
  sw[a] = srcB;
  sw[b] = srcA;
  [a, b].forEach((k) => sw[k] === k && delete sw[k]);
  return sw;
}
