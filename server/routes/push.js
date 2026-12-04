import express from 'express';
import { query } from '../db.js';
import { HttpError, handle } from '../http.js';
import { requireUser } from '../auth.js';
import { pushConfigured, sendPush } from '../push.js';
import { reminders } from '../../src/lib/reminders.js';
import { dayPlan, routineName, setActivePlan } from '../../src/lib/plan.js';
import { dowOf, today, weekOf } from '../../src/lib/dates.js';
import { dayItems } from '../../src/lib/mission.js';

const router = express.Router();
const B64U = /^[A-Za-z0-9_-]+$/;

/* Clave pública para que el navegador se suscriba (null si no está configurado) */
router.get('/key', (req, res) => res.json({ publicKey: pushConfigured() ? process.env.VAPID_PUBLIC_KEY : null }));

router.post(
  '/subscribe',
  requireUser,
  handle(async (req, res) => {
    if (!pushConfigured()) throw new HttpError(503, 'Las notificaciones no están configuradas en el servidor.');
    const { endpoint, keys } = req.body || {};
    let url;
    try {
      url = new URL(endpoint);
    } catch {
      throw new HttpError(400, 'Suscripción no válida.');
    }
    if (url.protocol !== 'https:' || !B64U.test(keys?.p256dh || '') || !B64U.test(keys?.auth || '')) throw new HttpError(400, 'Suscripción no válida.');
    await query(
      `INSERT INTO push_subscriptions (endpoint, user_id, p256dh, auth) VALUES ($1, $2, $3, $4)
       ON CONFLICT (endpoint) DO UPDATE SET user_id = EXCLUDED.user_id, p256dh = EXCLUDED.p256dh, auth = EXCLUDED.auth`,
      [endpoint, req.user.id, keys.p256dh, keys.auth]
    );
    res.status(201).json({ ok: true });
  })
);

router.post(
  '/unsubscribe',
  requireUser,
  handle(async (req, res) => {
    await query('DELETE FROM push_subscriptions WHERE endpoint = $1 AND user_id = $2', [String(req.body?.endpoint || ''), req.user.id]);
    res.json({ ok: true });
  })
);

export async function sendToUser(userId, message) {
  const { rows } = await query('SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = $1', [userId]);
  let sent = 0;
  for (const sub of rows) {
    const r = await sendPush(sub, message);
    if (r === 'ok') sent += 1;
    if (r === 'gone') await query('DELETE FROM push_subscriptions WHERE endpoint = $1', [sub.endpoint]);
  }
  return sent;
}

/* Aviso de prueba a los dispositivos del usuario */
router.post(
  '/test',
  requireUser,
  handle(async (req, res) => {
    if (!pushConfigured()) throw new HttpError(503, 'Las notificaciones no están configuradas en el servidor.');
    const first = (req.user.name || '').trim().split(/\s+/)[0];
    const sent = await sendToUser(req.user.id, {
      title: 'Aviso de prueba',
      body: `¡Funciona${first ? `, ${first}` : ''}! Te avisaré al acabar cada descanso y cuando te quede algo por hacer.`,
      tag: 'kynetia-test',
      url: '/#hoy'
    });
    if (!sent) throw new HttpError(404, 'No hay ningún dispositivo suscrito. Activa los avisos de nuevo.');
    res.json({ sent });
  })
);

/* Lo que toca hoy en el plan, en una línea: «Gimnasio T1 · Torso · Carrera 35' suave» */
export function todayLine(state, d = today()) {
  setActivePlan(state);
  const p = dayPlan(weekOf(d), dowOf(d));
  const parts = [];
  if (p.gym) parts.push(`Gimnasio ${p.gym} · ${routineName(p.gym)}`);
  if (p.run && p.run !== 'Descanso' && p.run !== '—') parts.push(`Carrera: ${p.run}`);
  if (p.bike) parts.push(`Bici: ${p.bike}`);
  if (p.swim) parts.push(p.swim);
  if (p.other) parts.push(p.other);
  return parts;
}

const freshState = (data) => ({ workouts: [], runs: [], rides: [], swims: [], body: [], food: {}, habits: {}, hyroxTests: [], hyroxSims: [], customExercises: [], customRoutines: [], settings: {}, ...data });

async function subscribers() {
  const { rows } = await query(
    `SELECT d.user_id, d.data FROM user_data d
      WHERE EXISTS (SELECT 1 FROM push_subscriptions p WHERE p.user_id = d.user_id)
        AND coalesce((d.data -> 'settings' ->> 'avisos')::boolean, false)`
  );
  return rows;
}

function checkCron(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) throw new HttpError(401, 'No autorizado.');
  process.env.TZ = 'Europe/Madrid'; // las horas de los avisos son las de España
}

/**
 * Cada aviso tiene dos tareas en vercel.json (una hora UTC de invierno y otra de verano).
 * Solo envía la que cae en la hora de España que toca; la otra no hace nada.
 * (?force=1 lo salta, para las pruebas.)
 */
const madridHour = () => Number(new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', hour: 'numeric', hourCycle: 'h23' }).format(new Date()));
const offHour = (req, hour) => req.query?.force !== '1' && madridHour() !== hour;

/**
 * Por la mañana (Vercel Cron): «Hoy toca…» a todos los que tienen entreno en el plan,
 * aunque no hayan abierto la app. Los días de descanso no se manda nada.
 */
export const cronMorning = handle(async (req, res) => {
  checkCron(req);
  if (offHour(req, 9)) return res.json({ skipped: true, hora: madridHour() });
  if (!pushConfigured()) return res.json({ users: 0, sent: 0, note: 'push sin configurar' });
  const rows = await subscribers();
  let sent = 0;
  for (const { user_id: userId, data } of rows) {
    const state = freshState(data);
    if (state.settings.avisoManana === false) continue;
    let parts = [];
    try {
      parts = todayLine(state);
    } catch {
      parts = [];
    }
    if (!parts.length) continue;
    const first = String(state.settings.nombre || '').trim().split(/\s+/)[0];
    sent += await sendToUser(userId, {
      title: `${first ? `${first}, hoy` : 'Hoy'} toca entrenar`,
      body: parts.join(' · '),
      tag: 'kynetia-morning',
      url: '/#hoy'
    });
  }
  res.json({ users: rows.length, sent });
});

/**
 * Por la tarde (Vercel Cron): mira qué le falta a cada usuario y le manda un resumen.
 */
export const cron = handle(async (req, res) => {
  checkCron(req);
  if (offHour(req, 17)) return res.json({ skipped: true, hora: madridHour() });
  if (!pushConfigured()) return res.json({ users: 0, sent: 0, note: 'push sin configurar' });
  const rows = await subscribers();
  let sent = 0;
  for (const { user_id: userId, data } of rows) {
    const state = freshState(data);
    let pending = [];
    try {
      setActivePlan(state); // el plan de cada usuario
      pending = reminders(state, new Date());
    } catch {
      pending = [];
    }
    if (!pending.length) continue;
    // Un solo pendiente: su nombre de título («Agua», «Entreno»…). Varios: «Te queda por hoy» y la lista
    const one = pending.length === 1;
    const title = one ? pending[0].title : `Te quedan ${pending.length} cosas por hoy`;
    const body = one ? pending[0].text : pending.map((p) => p.title).join(' · ');
    sent += await sendToUser(userId, { title, body, url: `/${pending[0].href}` });
  }
  res.json({ users: rows.length, sent });
});

/* Sesiones del plan de hoy que aún no se han registrado (gimnasio, carrera, bici, natación, otro) */
function pendingSessions(state, d = today()) {
  setActivePlan(state);
  return dayItems(state, d).filter((i) => ['gym', 'run', 'bike', 'swim', 'other'].includes(i.key) && !i.done);
}

/**
 * Por la noche (20:00, Vercel Cron): si te queda una sesión del plan sin registrar, te lo recuerda.
 * Se puede quitar en Perfil → Avisos.
 */
export const cronEvening = handle(async (req, res) => {
  checkCron(req);
  if (offHour(req, 20)) return res.json({ skipped: true, hora: madridHour() });
  if (!pushConfigured()) return res.json({ users: 0, sent: 0, note: 'push sin configurar' });
  const rows = await subscribers();
  let sent = 0;
  for (const { user_id: userId, data } of rows) {
    const state = freshState(data);
    if (state.settings.avisoNoche === false) continue;
    let left = [];
    try {
      left = pendingSessions(state);
    } catch {
      left = [];
    }
    if (!left.length) continue;
    const names = left.map((i) => i.label.split(' · ')[0]);
    sent += await sendToUser(userId, {
      title: left.length === 1 ? `Aún te queda: ${names[0]}` : `Aún te quedan ${left.length} sesiones`,
      body: `${names.join(' y ')}. Si ya la hiciste, apúntala para que cuente en tu semana.`,
      tag: 'kynetia-evening',
      url: '/#entreno'
    });
  }
  res.json({ users: rows.length, sent });
});

export default router;
