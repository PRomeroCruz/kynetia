import express from 'express';
import { query } from '../db.js';
import { HttpError, handle } from '../http.js';
import { createHash, randomBytes } from 'node:crypto';
import { endSession, fakeVerify, hashPassword, publicUser, requireUser, startSession, verifyPassword } from '../auth.js';
import { mailConfigured, resetEmail, sendMail } from '../mail.js';
import { mirror } from './data.js';
import { DEMO_EMAIL, DEMO_NAME, buildDemo } from '../../src/data/demo.js';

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
               CASE WHEN $4 OR NOT EXISTS (SELECT 1 FROM users WHERE email <> 'demo@kynetia.app') THEN 'admin' ELSE 'user' END,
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

const sha = (t) => createHash('sha256').update(t).digest('hex');

/* Origen de la web (para el enlace del correo) */
function siteOrigin(req) {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '');
  const proto = req.headers['x-forwarded-proto'] || (req.secure ? 'https' : 'http');
  return `${proto}://${req.headers['x-forwarded-host'] || req.headers.host}`;
}

/* Olvidé mi contraseña: manda un enlace por correo.
   Responde siempre igual para no revelar qué correos están registrados. */
router.post(
  '/forgot',
  handle(async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!EMAIL.test(email)) throw new HttpError(400, 'Escribe un correo válido.');
    if (!mailConfigured()) return res.json({ ok: true, mail: false });
    const { rows } = await query('SELECT id, name FROM users WHERE email = $1 AND NOT blocked', [email]);
    if (rows[0]) {
      const token = randomBytes(32).toString('base64url');
      await query('DELETE FROM password_resets WHERE user_id = $1 OR expires_at < now()', [rows[0].id]);
      await query("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')", [sha(token), rows[0].id]);
      await sendMail({ to: email, ...resetEmail(rows[0].name, `${siteOrigin(req)}/#restablecer=${token}`) });
    }
    res.json({ ok: true, mail: true });
  })
);

/* Poner la contraseña nueva con el enlace del correo */
router.post(
  '/reset',
  handle(async (req, res) => {
    const token = String(req.body?.token || '');
    const password = String(req.body?.password || '');
    if (password.length < 8 || password.length > 200) throw new HttpError(400, 'La contraseña debe tener al menos 8 caracteres.');
    const { rows } = await query(
      `UPDATE password_resets SET used = true
        WHERE token_hash = $1 AND NOT used AND expires_at > now()
        RETURNING user_id`,
      [sha(token)]
    );
    if (!rows[0]) throw new HttpError(400, 'El enlace no es válido o ha caducado. Pide otro.');
    const id = rows[0].user_id;
    await query('UPDATE users SET password_hash = $2, failed_logins = 0, locked_until = NULL WHERE id = $1', [id, await hashPassword(password)]);
    await query('DELETE FROM sessions WHERE user_id = $1', [id]);
    const u = await query('SELECT id, email, name, role FROM users WHERE id = $1', [id]);
    await startSession(req, res, id);
    res.json({ user: publicUser(u.rows[0]) });
  })
);


/* Cuenta de demostración: entra sin contraseña y deja los datos de ejemplo
   como nuevos (10 semanas hasta hoy). Se apaga con DEMO=off. */
export const demoEnabled = () => process.env.DEMO !== 'off';
const isoToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });

router.post(
  '/demo',
  handle(async (req, res) => {
    if (!demoEnabled()) throw new HttpError(404, 'La cuenta de demostración no está activada.');
    // Contraseña aleatoria que nadie conoce: solo se entra con este botón
    const { rows } = await query(
      `INSERT INTO users (email, name, password_hash, role) VALUES ($1, $2, $3, 'user')
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, role = 'user', blocked = false, last_login_at = now()
       RETURNING id, email, name, role`,
      [DEMO_EMAIL, DEMO_NAME, await hashPassword(randomBytes(24).toString('base64url'))]
    );
    const u = rows[0];
    const data = buildDemo(isoToday());
    await query(
      `INSERT INTO user_data (user_id, data, version) VALUES ($1, $2::jsonb, 1)
       ON CONFLICT (user_id) DO UPDATE SET data = EXCLUDED.data, version = user_data.version + 1, updated_at = now()`,
      [u.id, JSON.stringify(data)]
    );
    await mirror(u.id, data);
    await startSession(req, res, u.id);
    res.json({ user: publicUser(u) });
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
