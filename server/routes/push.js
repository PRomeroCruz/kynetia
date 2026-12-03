import express from 'express';
import { query } from '../db.js';
import { HttpError, handle } from '../http.js';
import { requireUser } from '../auth.js';
import { pushConfigured, sendPush } from '../push.js';
import { reminders } from '../../src/lib/reminders.js';
import { setActivePlan } from '../../src/lib/plan.js';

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

/**
 * Tarea programada (Vercel Cron, una vez al día por la tarde):
 * mira qué le falta a cada usuario y le manda un resumen.
 */
export const cron = handle(async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) throw new HttpError(401, 'No autorizado.');
  if (!pushConfigured()) return res.json({ users: 0, sent: 0, note: 'push sin configurar' });
  process.env.TZ = 'Europe/Madrid'; // las horas de los avisos son las de España
  const { rows } = await query(
    `SELECT d.user_id, d.data FROM user_data d
      WHERE EXISTS (SELECT 1 FROM push_subscriptions p WHERE p.user_id = d.user_id)
        AND coalesce((d.data -> 'settings' ->> 'avisos')::boolean, false)`
  );
  let sent = 0;
  for (const { user_id: userId, data } of rows) {
    const state = { workouts: [], runs: [], body: [], food: {}, habits: {}, hyroxTests: [], hyroxSims: [], customExercises: [], customRoutines: [], ...data };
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

export default router;
