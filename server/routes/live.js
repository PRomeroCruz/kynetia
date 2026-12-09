import express from 'express';
import { query } from '../db.js';
import { handle } from '../http.js';
import { requireUser } from '../auth.js';
import { pushConfigured } from '../push.js';
import { today } from '../../src/lib/dates.js';
import { sendToUser } from './push.js';

/* =========================================================
   Entreno en curso
   - El móvil manda un resumen de la sesión (rutina, series,
     ejercicio actual) para verlo en Hoy desde otro dispositivo.
   - Si hay descanso en marcha, el servidor espera a que acabe
     y manda un aviso push (llega con la pantalla bloqueada o
     con la app en segundo plano, también en iPhone).
   ========================================================= */
const router = express.Router();
const MAX_WAIT = 285 * 1000; // las funciones de Vercel (plan gratis) duran como mucho 300 s
const STALE_HOURS = 6;

/* Deja que la función siga viva tras responder (Vercel); en local no hace falta */
function keepAlive(promise) {
  try {
    const ctx = globalThis[Symbol.for('@vercel/request-context')]?.get?.();
    if (ctx?.waitUntil) return ctx.waitUntil(promise);
  } catch {
    /* fuera de Vercel */
  }
  promise.catch(() => {});
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function restAlarm(userId, token, endMs, message) {
  await sleep(Math.max(0, endMs - Date.now()));
  // ¿Sigue siendo el mismo descanso? (si saltas el descanso o marcas otra serie, cambia)
  const { rows } = await query('SELECT rest_token FROM live_sessions WHERE user_id = $1', [userId]);
  if (rows[0]?.rest_token !== token) return;
  await sendToUser(userId, message);
}

const clean = (v, max = 80) => String(v ?? '').slice(0, max);

/* Si la base de datos aún no tiene la tabla (no se ha ejecutado db:setup), se crea sola */
let ready = null;
function ensureTable() {
  ready ??= query(`CREATE TABLE IF NOT EXISTS live_sessions (
      user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      data jsonb, rest_token text, rest_end timestamptz,
      updated_at timestamptz NOT NULL DEFAULT now());
    ALTER TABLE users ADD COLUMN IF NOT EXISTS last_seen_at timestamptz`).catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}
router.use((req, res, next) => {
  ensureTable().then(() => next(), next);
});

router.get(
  '/',
  requireUser,
  handle(async (req, res) => {
    // Una sola consulta para el «pulso» de los dispositivos: sesión en directo + versión de los datos
    const { rows } = await query(
      `SELECT l.data, l.updated_at, (SELECT version FROM user_data WHERE user_id = $1) AS version
         FROM (SELECT 1) one
         LEFT JOIN live_sessions l
           ON l.user_id = $1 AND l.data IS NOT NULL AND l.updated_at > now() - interval '${STALE_HOURS} hours'`,
      [req.user.id]
    );
    // Presencia: «en línea» / «visto hace…» en el panel de administración (como mucho una escritura cada 30 s)
    query(`UPDATE users SET last_seen_at = now() WHERE id = $1 AND (last_seen_at IS NULL OR last_seen_at < now() - interval '30 seconds')`, [req.user.id]).catch(() => {});
    // Amigos en el mismo pulso: quién está conectado e invitaciones nuevas (para avisar al momento)
    let friends = null;
    try {
      const f = await query(
        `SELECT u.id, u.name, f.status, f.friend_id = $1 AS incoming, coalesce(u.last_seen_at > now() - interval '90 seconds', false) AS online
           FROM friendships f
           JOIN users u ON u.id = CASE WHEN f.user_id = $1 THEN f.friend_id ELSE f.user_id END
          WHERE (f.user_id = $1 OR f.friend_id = $1) AND NOT u.blocked`,
        [req.user.id]
      );
      // Retos que te han propuesto (para avisar al momento)
      const ch = await query(`SELECT c.id, u.name FROM challenges c JOIN users u ON u.id = c.from_id WHERE c.to_id = $1 AND c.start_day + c.days > $2::date`, [req.user.id, today()]).catch(() => ({ rows: [] }));
      friends = {
        sig: [...f.rows.map((r) => `${r.id}:${r.status}:${r.incoming ? 'i' : 'o'}`), ...ch.rows.map((c) => `c:${c.id}`)].sort().join('|'),
        challenges: ch.rows.map((c) => ({ id: c.id, name: c.name })),
        online: f.rows.filter((r) => r.status === 'accepted' && r.online).map((r) => ({ id: r.id, name: r.name })),
        incoming: f.rows.filter((r) => r.status === 'pending' && r.incoming).map((r) => ({ id: r.id, name: r.name }))
      };
    } catch {
      friends = null; // aún no hay tabla de amigos
    }
    res.json({ live: rows[0]?.data || null, updatedAt: rows[0]?.updated_at || null, version: rows[0]?.version || 0, friends });
  })
);

router.put(
  '/',
  requireUser,
  handle(async (req, res) => {
    const { live = null, rest = null } = req.body || {};
    const data = live
      ? {
          title: clean(live.title),
          rut: clean(live.rut, 12),
          start: Number(live.start) || Date.now(),
          done: Math.max(0, Number(live.done) || 0),
          total: Math.max(0, Number(live.total) || 0),
          current: clean(live.current),
          next: clean(live.next, 120),
          device: clean(live.device, 40)
        }
      : null;
    const restEnd = rest && Number(rest.end) > Date.now() ? Number(rest.end) : null;
    const token = restEnd ? clean(rest.token, 40) || String(restEnd) : null;
    await query(
      `INSERT INTO live_sessions (user_id, data, rest_token, rest_end, updated_at) VALUES ($1, $2::jsonb, $3, $4, now())
       ON CONFLICT (user_id) DO UPDATE SET data = EXCLUDED.data, rest_token = EXCLUDED.rest_token, rest_end = EXCLUDED.rest_end, updated_at = now()`,
      [req.user.id, data ? JSON.stringify(data) : null, token, restEnd ? new Date(restEnd) : null]
    );
    let alarm = false;
    if (restEnd && pushConfigured() && restEnd - Date.now() <= MAX_WAIT) {
      alarm = true;
      keepAlive(
        restAlarm(req.user.id, token, restEnd, {
          title: 'Descanso terminado',
          body: data?.next ? `A por la siguiente: ${data.next}` : '¡A por la siguiente serie!',
          url: '/#entreno',
          tag: 'kynetia-rest'
        })
      );
    }
    res.json({ ok: true, alarm });
  })
);

export default router;
