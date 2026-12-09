import express from 'express';
import { randomInt } from 'node:crypto';
import { query } from '../db.js';
import { HttpError, handle } from '../http.js';
import { requireUser } from '../auth.js';
import { CHALLENGES, CHALLENGE_DAYS, challengeScore, friendStats } from '../../src/lib/friends.js';
import { addDays, today } from '../../src/lib/dates.js';

/* =========================================================
   Amigos
   - Cada usuario tiene un código (KYN-XXXXXX) para que le añadan.
   - También se puede invitar con el correo exacto de la cuenta.
   - Una amistad es una fila (quien pide → quien recibe) que pasa
     de «pending» a «accepted» cuando el otro acepta.
   - De un amigo solo se ve el resumen de entreno (friendStats):
     nada de peso corporal, comida ni notas.
   ========================================================= */
const router = express.Router();
router.use(requireUser);

const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const UUID = /^[0-9a-f-]{36}$/i;
const MAX_FRIENDS = 50;

let ready = null;
function ensure() {
  ready ??= query(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS friend_code text UNIQUE;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS last_seen_at timestamptz;
    CREATE TABLE IF NOT EXISTS friendships (
      user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      friend_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status     text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted')),
      created_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, friend_id),
      CHECK (user_id <> friend_id)
    );
    CREATE INDEX IF NOT EXISTS friendships_friend_idx ON friendships(friend_id);
    CREATE TABLE IF NOT EXISTS challenges (
      id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      from_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      to_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      metric     text NOT NULL,
      days       int  NOT NULL CHECK (days BETWEEN 1 AND 31),
      start_day  date NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      CHECK (from_id <> to_id)
    );
    CREATE INDEX IF NOT EXISTS challenges_from_idx ON challenges(from_id);
    CREATE INDEX IF NOT EXISTS challenges_to_idx ON challenges(to_id);`).catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}
router.use((req, res, next) => {
  ensure().then(() => next(), next);
});

/* Código del usuario (se crea la primera vez) */
async function codeOf(userId) {
  const { rows } = await query('SELECT friend_code FROM users WHERE id = $1', [userId]);
  if (rows[0]?.friend_code) return rows[0].friend_code;
  for (let i = 0; i < 6; i += 1) {
    const code = `KYN-${Array.from({ length: 6 }, () => ABC[randomInt(ABC.length)]).join('')}`;
    try {
      const r = await query('UPDATE users SET friend_code = $2 WHERE id = $1 AND friend_code IS NULL RETURNING friend_code', [userId, code]);
      if (r.rows[0]) return r.rows[0].friend_code;
      const again = await query('SELECT friend_code FROM users WHERE id = $1', [userId]);
      if (again.rows[0]?.friend_code) return again.rows[0].friend_code;
    } catch {
      /* código repetido: se prueba otro */
    }
  }
  throw new HttpError(500, 'No se pudo crear tu código de amigo.');
}

/* Lista: tu código, tus amigos (con su resumen), invitaciones recibidas y enviadas */
router.get(
  '/',
  handle(async (req, res) => {
    const me = req.user.id;
    const code = await codeOf(me);
    const { rows } = await query(
      `SELECT f.user_id, f.friend_id, f.status, f.created_at,
              u.id, u.name, greatest(u.last_seen_at, u.last_login_at) AS seen, d.data
         FROM friendships f
         JOIN users u ON u.id = CASE WHEN f.user_id = $1 THEN f.friend_id ELSE f.user_id END
         LEFT JOIN user_data d ON d.user_id = u.id AND f.status = 'accepted'
        WHERE (f.user_id = $1 OR f.friend_id = $1) AND NOT u.blocked
        ORDER BY f.created_at`,
      [me]
    );
    const friends = [];
    const incoming = [];
    const outgoing = [];
    rows.forEach((r) => {
      const base = { id: r.id, name: r.name, since: r.created_at };
      if (r.status === 'accepted') {
        let stats = null;
        try {
          stats = friendStats(r.data || {});
        } catch {
          stats = null;
        }
        friends.push({ ...base, seen: r.seen, stats });
      } else if (r.friend_id === me) incoming.push(base);
      else outgoing.push(base);
    });
    // Retos: el marcador se calcula con los datos de los dos
    const datas = Object.fromEntries(rows.filter((r) => r.status === 'accepted').map((r) => [r.id, r.data || {}]));
    const mine = await query('SELECT data FROM user_data WHERE user_id = $1', [me]);
    datas[me] = mine.rows[0]?.data || {};
    const d = today(); // fecha de España (no la del servidor de la base de datos)
    const ch = await query(
      `SELECT id, from_id, to_id, metric, days, to_char(start_day, 'YYYY-MM-DD') AS start
         FROM challenges WHERE (from_id = $1 OR to_id = $1) AND start_day > $2::date - 60
        ORDER BY start_day DESC, created_at DESC`,
      [me, d]
    );
    const challenges = ch.rows
      .filter((c) => datas[c.from_id === me ? c.to_id : c.from_id])
      .map((c) => {
        const other = c.from_id === me ? c.to_id : c.from_id;
        const end = addDays(c.start, c.days - 1);
        return {
          id: c.id,
          friend: other,
          mineCreated: c.from_id === me,
          metric: c.metric,
          start: c.start,
          end,
          done: end < d,
          me: challengeScore(datas[me], c.metric, c.start, end),
          them: challengeScore(datas[other], c.metric, c.start, end)
        };
      });
    res.json({ code, friends, incoming, outgoing, challenges });
  })
);

/* Proponer un reto a un amigo: empieza hoy y dura los días elegidos */
router.post(
  '/challenges',
  handle(async (req, res) => {
    const me = req.user.id;
    const to = String(req.body?.to || '');
    const metric = String(req.body?.metric || '');
    const days = Number(req.body?.days);
    if (!UUID.test(to)) throw new HttpError(400, 'Amigo no válido.');
    if (!CHALLENGES[metric]) throw new HttpError(400, 'Ese reto no existe.');
    if (!CHALLENGE_DAYS.includes(days)) throw new HttpError(400, 'Elige cuántos días dura.');
    const f = await query(`SELECT 1 FROM friendships WHERE status = 'accepted' AND ((user_id = $1 AND friend_id = $2) OR (user_id = $2 AND friend_id = $1))`, [me, to]);
    if (!f.rows[0]) throw new HttpError(403, 'Solo puedes retar a tus amigos.');
    const open = await query(`SELECT count(*)::int AS n FROM challenges WHERE ((from_id = $1 AND to_id = $2) OR (from_id = $2 AND to_id = $1)) AND start_day + days > $3::date`, [me, to, today()]);
    if (open.rows[0].n >= 5) throw new HttpError(400, 'Ya tenéis 5 retos en marcha. Espera a que acabe alguno.');
    const r = await query('INSERT INTO challenges (from_id, to_id, metric, days, start_day) VALUES ($1, $2, $3, $4, $5) RETURNING id', [me, to, metric, days, today()]);
    res.status(201).json({ ok: true, id: r.rows[0].id });
  })
);

/* Quitar un reto (cualquiera de los dos) */
router.delete(
  '/challenges/:id',
  handle(async (req, res) => {
    if (!UUID.test(req.params.id)) throw new HttpError(400, 'Reto no válido.');
    await query('DELETE FROM challenges WHERE id = $1 AND (from_id = $2 OR to_id = $2)', [req.params.id, req.user.id]);
    res.json({ ok: true });
  })
);

/* Enviar invitación con el código o el correo exacto */
router.post(
  '/',
  handle(async (req, res) => {
    const me = req.user.id;
    const raw = String(req.body?.to || '').trim().slice(0, 120);
    if (!raw) throw new HttpError(400, 'Escribe el código de tu amigo o su correo.');
    const byCode = /^kyn-?[a-z0-9]{6}$/i.test(raw);
    const value = byCode ? `KYN-${raw.replace(/^kyn-?/i, '').toUpperCase()}` : raw.toLowerCase();
    const { rows } = await query(`SELECT id, name FROM users WHERE ${byCode ? 'friend_code' : 'email'} = $1 AND NOT blocked`, [value]);
    const other = rows[0];
    // Mismo mensaje exista o no la cuenta, para no revelar qué correos están registrados
    if (!other) throw new HttpError(404, byCode ? 'No hay nadie con ese código.' : 'No encontramos a nadie con ese correo. Pídele su código de amigo (está en su pantalla de Amigos).');
    if (other.id === me) throw new HttpError(400, 'Ese eres tú.');
    const count = await query(`SELECT count(*)::int AS n FROM friendships WHERE (user_id = $1 OR friend_id = $1)`, [me]);
    if (count.rows[0].n >= MAX_FRIENDS) throw new HttpError(400, `Puedes tener como mucho ${MAX_FRIENDS} amigos e invitaciones.`);
    const existing = await query('SELECT user_id, status FROM friendships WHERE (user_id = $1 AND friend_id = $2) OR (user_id = $2 AND friend_id = $1)', [me, other.id]);
    const ex = existing.rows[0];
    if (ex?.status === 'accepted') throw new HttpError(409, `${other.name} ya es tu amigo.`);
    if (ex && ex.user_id === me) throw new HttpError(409, `Ya le enviaste una invitación a ${other.name}.`);
    if (ex) {
      // Te había invitado él: se aceptan los dos a la vez
      await query(`UPDATE friendships SET status = 'accepted' WHERE user_id = $1 AND friend_id = $2`, [other.id, me]);
      return res.json({ ok: true, accepted: true, name: other.name });
    }
    await query('INSERT INTO friendships (user_id, friend_id) VALUES ($1, $2)', [me, other.id]);
    res.status(201).json({ ok: true, accepted: false, name: other.name });
  })
);

/* Aceptar una invitación recibida */
router.post(
  '/:id/accept',
  handle(async (req, res) => {
    if (!UUID.test(req.params.id)) throw new HttpError(400, 'Usuario no válido.');
    const r = await query(`UPDATE friendships SET status = 'accepted' WHERE user_id = $1 AND friend_id = $2 AND status = 'pending' RETURNING user_id`, [req.params.id, req.user.id]);
    if (!r.rows[0]) throw new HttpError(404, 'Esa invitación ya no existe.');
    res.json({ ok: true });
  })
);

/* Quitar un amigo, rechazar una invitación o cancelar la que enviaste */
router.delete(
  '/:id',
  handle(async (req, res) => {
    if (!UUID.test(req.params.id)) throw new HttpError(400, 'Usuario no válido.');
    await query('DELETE FROM friendships WHERE (user_id = $1 AND friend_id = $2) OR (user_id = $2 AND friend_id = $1)', [req.user.id, req.params.id]);
    await query('DELETE FROM challenges WHERE (from_id = $1 AND to_id = $2) OR (from_id = $2 AND to_id = $1)', [req.user.id, req.params.id]);
    res.json({ ok: true });
  })
);

export default router;
