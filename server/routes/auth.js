import express from 'express';
import { query } from '../db.js';
import { HttpError, handle } from '../http.js';
import { endSession, fakeVerify, hashPassword, publicUser, requireUser, startSession, verifyPassword } from '../auth.js';

const router = express.Router();
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_TRIES = 5;
const LOCK_MIN = 15;

function readCredentials(body, withName = false) {
  const email = String(body?.email || '').trim().toLowerCase();
  const password = String(body?.password || '');
  if (!EMAIL.test(email) || email.length > 120) throw new HttpError(400, 'Escribe un correo válido.');
  if (password.length < 8 || password.length > 200) throw new HttpError(400, 'La contraseña debe tener al menos 8 caracteres.');
  if (!withName) return { email, password };
  const name = String(body?.name || '').trim();
  if (!name || name.length > 40) throw new HttpError(400, 'Escribe tu nombre (máximo 40 letras).');
  return { email, password, name };
}

/* Crear cuenta. El primer usuario (o el correo de ADMIN_EMAIL) es administrador. */
router.post(
  '/register',
  handle(async (req, res) => {
    const { email, password, name } = readCredentials(req.body, true);
    const exists = await query('SELECT 1 FROM users WHERE email = $1', [email]);
    if (exists.rows.length) throw new HttpError(409, 'Ya hay una cuenta con ese correo. Inicia sesión.');
    const admin = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const { rows } = await query(
      `INSERT INTO users (email, name, password_hash, role, last_login_at)
       VALUES ($1, $2, $3,
               CASE WHEN $4 OR NOT EXISTS (SELECT 1 FROM users) THEN 'admin' ELSE 'user' END,
               now())
       RETURNING id, email, name, role`,
      [email, name, await hashPassword(password), email === admin]
    );
    await startSession(req, res, rows[0].id);
    res.status(201).json({ user: publicUser(rows[0]) });
  })
);

/* Iniciar sesión, con bloqueo temporal tras varios intentos fallidos */
router.post(
  '/login',
  handle(async (req, res) => {
    const { email, password } = readCredentials(req.body);
    const { rows } = await query(
      `SELECT id, email, name, role, blocked, password_hash, failed_logins,
              CEIL(EXTRACT(EPOCH FROM (locked_until - now())) / 60)::int AS lock_min
         FROM users WHERE email = $1`,
      [email]
    );
    const u = rows[0];
    if (!u) {
      await fakeVerify(password);
      throw new HttpError(401, 'Correo o contraseña incorrectos.');
    }
    if (u.lock_min > 0) throw new HttpError(429, `Demasiados intentos. Prueba otra vez en ${u.lock_min} min.`);
    if (!(await verifyPassword(password, u.password_hash))) {
      const fails = u.failed_logins + 1;
      const lock = fails >= MAX_TRIES;
      await query(
        `UPDATE users SET failed_logins = $2,
                locked_until = CASE WHEN $3 THEN now() + make_interval(mins => $4) ELSE locked_until END
          WHERE id = $1`,
        [u.id, lock ? 0 : fails, lock, LOCK_MIN]
      );
      if (lock) throw new HttpError(429, `Demasiados intentos. Prueba otra vez en ${LOCK_MIN} min.`);
      throw new HttpError(401, 'Correo o contraseña incorrectos.');
    }
    if (u.blocked) throw new HttpError(403, 'Esta cuenta está bloqueada. Habla con el administrador.');
    await query('UPDATE users SET failed_logins = 0, locked_until = NULL, last_login_at = now() WHERE id = $1', [u.id]);
    await startSession(req, res, u.id);
    res.json({ user: publicUser(u) });
  })
);

router.post(
  '/logout',
  handle(async (req, res) => {
    await endSession(req, res);
    res.json({ ok: true });
  })
);

/* Usuario actual (null si no hay sesión) */
router.get('/me', (req, res) => res.json({ user: req.user ? publicUser(req.user) : null }));

router.patch(
  '/me',
  requireUser,
  handle(async (req, res) => {
    const name = String(req.body?.name || '').trim();
    if (!name || name.length > 40) throw new HttpError(400, 'Escribe tu nombre (máximo 40 letras).');
    const { rows } = await query('UPDATE users SET name = $2 WHERE id = $1 RETURNING id, email, name, role', [req.user.id, name]);
    res.json({ user: publicUser(rows[0]) });
  })
);

/* Cambiar la contraseña: cierra las demás sesiones abiertas */
router.post(
  '/password',
  requireUser,
  handle(async (req, res) => {
    const current = String(req.body?.current || '');
    const next = String(req.body?.next || '');
    if (next.length < 8 || next.length > 200) throw new HttpError(400, 'La nueva contraseña debe tener al menos 8 caracteres.');
    const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    if (!(await verifyPassword(current, rows[0].password_hash))) throw new HttpError(401, 'La contraseña actual no es correcta.');
    await query('UPDATE users SET password_hash = $2 WHERE id = $1', [req.user.id, await hashPassword(next)]);
    await query('DELETE FROM sessions WHERE user_id = $1', [req.user.id]);
    await startSession(req, res, req.user.id);
    res.json({ ok: true });
  })
);

/* Borrar la cuenta y todos sus datos */
router.delete(
  '/me',
  requireUser,
  handle(async (req, res) => {
    const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    if (!(await verifyPassword(String(req.body?.password || ''), rows[0].password_hash))) throw new HttpError(401, 'La contraseña no es correcta.');
    await query('DELETE FROM users WHERE id = $1', [req.user.id]);
    await endSession(req, res);
    res.json({ ok: true });
  })
);

export default router;
