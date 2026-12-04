import { dowOf, today, weekOf } from './dates.js';
import { dayPlan, routineName } from './plan.js';
import { habitOf } from './mission.js';
import { dayTotal } from './nutrition.js';
import { targets } from './metabolism.js';

/* =========================================================
   Avisos: lo que te queda por hacer hoy según la hora
   ========================================================= */
const WEIGH_DAYS = [0, 2, 4];

export function reminders(state, now = new Date()) {
  const d = today();
  const hour = now.getHours() + now.getMinutes() / 60;
  const h = habitOf(state, d);
  const s = state.settings;
  const plan = dayPlan(weekOf(d), dowOf(d));
  const out = [];

  if (s.peso !== false && WEIGH_DAYS.includes(dowOf(d)) && hour >= 7 && hour < 13 && !state.body.some((b) => b.d === d && b.peso != null))
    out.push({ key: 'peso', icon: 'balanza', title: 'Toca pesarte', text: 'En ayunas y después del baño. Tarda 10 segundos.', href: '#pesar' });

  if (plan.gym && hour >= 17 && !h.gymDone && !state.workouts.some((w) => w.d === d))
    out.push({ key: 'gym', icon: 'pesa', title: `Te falta el gimnasio`, text: `Hoy toca ${plan.gym} · ${routineName(plan.gym)}.`, href: '#entreno' });

  if (plan.run && plan.run !== 'Descanso' && plan.run !== '—' && hour >= 18 && !h.runDone && !state.runs.some((r) => r.d === d))
    out.push({ key: 'run', icon: 'ruta', title: 'Te falta la carrera', text: plan.run, href: '#entreno' });

  if (state.settings?.creatina !== false && !h.crea && hour >= 13) out.push({ key: 'crea', icon: 'escudo', title: 'Creatina', text: 'Aún no la has marcado: 3-5 g con cualquier comida.', href: '#hoy' });

  // Agua: lo que deberías llevar a esta hora, repartido de 8 a 22 h
  const expected = Math.floor(Math.max(0, Math.min(1, (hour - 8) / 14)) * s.aguaObj);
  if (s.agua !== false && expected - (h.agua || 0) >= 3)
    out.push({ key: 'agua', icon: 'gota', title: 'Bebe agua', text: `Llevas ${h.agua || 0} vasos y a esta hora deberías ir por ${expected}.`, href: '#hoy' });

  const t = targets(state);
  if (t && hour >= 19) {
    const tot = dayTotal(state, d);
    if (tot.p < t.p * 0.7) out.push({ key: 'prot', icon: 'comida', title: 'Proteína baja', text: `Llevas ${Math.round(tot.p)} de ${t.p} g. Mira «¿Qué ceno hoy?».`, href: '#comida' });
  }
  return out;
}

/* Notificaciones del sistema (mientras la app esté abierta o en segundo plano) */
const SENT_KEY = () => `kynetia-avisos-${today()}`;

export async function notifyPending(state) {
  if (!state.settings.avisos || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  let sent = [];
  try {
    sent = JSON.parse(localStorage.getItem(SENT_KEY()) || '[]');
  } catch {
    sent = [];
  }
  const fresh = reminders(state).filter((r) => !sent.includes(r.key));
  if (!fresh.length) return;
  const reg = await navigator.serviceWorker?.getRegistration?.();
  fresh.slice(0, 2).forEach((r) => {
    const opts = { body: r.text, icon: '/kynetia-192.png', badge: '/kynetia-192.png', tag: r.key, data: { url: `/${r.href}` } };
    if (reg) reg.showNotification(r.title, opts);
    else new Notification(r.title, opts);
    sent.push(r.key);
  });
  localStorage.setItem(SENT_KEY(), JSON.stringify(sent));
}
