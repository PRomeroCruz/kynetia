import express from 'express';
import { query } from '../db.js';
import { HttpError, handle } from '../http.js';
import { requireAdmin } from '../auth.js';

const router = express.Router();
router.use(requireAdmin);
// Columna de presencia (por si la base de datos es anterior a la versión 1.13)
let seenCol = null;
router.use((req, res, next) => {
  seenCol ??= query('ALTER TABLE users ADD COLUMN IF NOT EXISTS last_seen_at timestamptz').catch((e) => {
    seenCol = null;
    throw e;
  });
  seenCol.then(() => next(), next);
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/* Resumen general para el panel */
router.get(
  '/stats',
  handle(async (req, res) => {
    const totals = await query(`
      SELECT (SELECT count(*) FROM users)::int AS users,
             (SELECT count(*) FROM users WHERE created_at > now() - interval '7 days')::int AS new_users,
             (SELECT count(*) FROM users WHERE greatest(last_seen_at, last_login_at) > now() - interval '7 days')::int AS active_users,
             (SELECT count(*) FROM users WHERE last_seen_at > now() - interval '2 minutes')::int AS online_users,
             (SELECT count(*) FROM users WHERE blocked)::int AS blocked_users,
             (SELECT count(*) FROM workouts)::int AS workouts,
             (SELECT coalesce(sum(volume_kg), 0) / 1000 FROM workouts)::float8 AS tonnes,
             (SELECT coalesce(sum(km), 0) FROM runs)::float8 AS km,
             (SELECT count(*) FROM daily_nutrition)::int AS food_days`);
    const weekly = await query(`
      SELECT to_char(w.week, 'YYYY-MM-DD') AS week,
             (SELECT count(*) FROM users u WHERE date_trunc('week', u.created_at) = w.week)::int AS signups,
             (SELECT count(*) FROM workouts x WHERE date_trunc('week', x.day) = w.week)::int AS workouts
        FROM generate_series(date_trunc('week', now()) - interval '7 weeks', date_trunc('week', now()), interval '1 week') AS w(week)
       ORDER BY w.week`);
    const exercises = await query(`
      SELECT exercise, count(*)::int AS sets, count(DISTINCT user_id)::int AS users
        FROM workout_sets WHERE exercise <> ''
       GROUP BY exercise ORDER BY sets DESC LIMIT 6`);
    res.json({ totals: totals.rows[0], weekly: weekly.rows, exercises: exercises.rows });
  })
);

/* Lista de usuarios con su actividad */
router.get(
  '/users',
  handle(async (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase().slice(0, 80);
    const { rows } = await query(
      `SELECT u.id, u.email, u.name, u.role, u.blocked, u.created_at, u.last_login_at,
              greatest(u.last_seen_at, u.last_login_at) AS last_seen_at,
              d.updated_at AS synced_at,
              (SELECT count(*) FROM workouts w WHERE w.user_id = u.id)::int AS workouts,
              (SELECT coalesce(sum(km), 0) FROM runs r WHERE r.user_id = u.id)::float8 AS km
         FROM users u LEFT JOIN user_data d ON d.user_id = u.id
        WHERE $1 = '' OR u.email LIKE '%' || $1 || '%' OR lower(u.name) LIKE '%' || $1 || '%'
        ORDER BY greatest(u.last_seen_at, u.last_login_at) DESC NULLS LAST, u.created_at DESC
        LIMIT 200`,
      [q]
    );
    res.json({ users: rows });
  })
);

function targetId(req) {
  const id = req.params.id;
  if (!UUID.test(id)) throw new HttpError(400, 'Usuario no válido.');
  if (id === req.user.id) throw new HttpError(400, 'No puedes cambiar ni borrar tu propia cuenta desde aquí.');
  return id;
}

/* Cambiar rol o bloquear / desbloquear */
router.patch(
  '/users/:id',
  handle(async (req, res) => {
    const id = targetId(req);
    const { role, blocked, resetPassword } = req.body || {};
    // Contraseña temporal (si el usuario la olvidó y no hay correo configurado)
    if (resetPassword === true) {
      const { randomInt } = await import('node:crypto');
      const abc = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const temp = Array.from({ length: 10 }, () => abc[randomInt(abc.length)]).join('');
      const { hashPassword } = await import('../auth.js');
      const r = await query('UPDATE users SET password_hash = $2, failed_logins = 0, locked_until = NULL WHERE id = $1 RETURNING id', [id, await hashPassword(temp)]);
      if (!r.rows[0]) throw new HttpError(404, 'Ese usuario no existe.');
      await query('DELETE FROM sessions WHERE user_id = $1', [id]);
      return res.json({ tempPassword: temp });
    }
    if (role !== undefined && !['user', 'admin'].includes(role)) throw new HttpError(400, 'Rol no válido.');
    const { rows } = await query(
      `UPDATE users SET role = coalesce($2, role), blocked = coalesce($3, blocked)
        WHERE id = $1 RETURNING id, email, name, role, blocked`,
      [id, role ?? null, typeof blocked === 'boolean' ? blocked : null]
    );
    if (!rows[0]) throw new HttpError(404, 'Ese usuario no existe.');
    if (rows[0].blocked) await query('DELETE FROM sessions WHERE user_id = $1', [id]);
    res.json({ user: rows[0] });
  })
);

router.delete(
  '/users/:id',
  handle(async (req, res) => {
    const id = targetId(req);
    const { rowCount } = await query('DELETE FROM users WHERE id = $1', [id]);
    if (!rowCount) throw new HttpError(404, 'Ese usuario no existe.');
    res.json({ ok: true });
  })
);

export default router;
