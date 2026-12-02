import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { query } from './db.js';
import { HttpError } from './http.js';

/* =========================================================
   Contraseñas, sesiones y permisos
   - Contraseñas: scrypt (incluido en Node) con sal aleatoria.
   - Sesión: token aleatorio en una cookie HttpOnly; en la base
     de datos solo se guarda su hash SHA-256.
   ========================================================= */
const scryptAsync = promisify(scrypt);
const COOKIE = 'kyn_session';
const SESSION_DAYS = 30;
const PARAMS = { N: 16384, r: 8, p: 1 };

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64, PARAMS);
  return `scrypt$${PARAMS.N}$${PARAMS.r}$${PARAMS.p}$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(password, stored) {
  const [alg, N, r, p, salt, key] = String(stored).split('$');
  if (alg !== 'scrypt') return false;
  const expected = Buffer.from(key, 'base64');
  const actual = await scryptAsync(password, Buffer.from(salt, 'base64'), expected.length, { N: +N, r: +r, p: +p });
  return timingSafeEqual(expected, actual);
}

/* Para no revelar si un correo existe: se comprueba contra un hash falso */
let dummyHash = null;
export async function fakeVerify(password) {
  dummyHash ||= await hashPassword('contraseña-de-relleno');
  await verifyPassword(password, dummyHash);
  return false;
}

const hashToken = (token) => createHash('sha256').update(token).digest('hex');

function parseCookies(header = '') {
  return Object.fromEntries(
    header
      .split(';')
      .map((c) => c.trim().split('='))
      .filter(([k, v]) => k && v)
      .map(([k, ...v]) => [k, decodeURIComponent(v.join('='))])
  );
}

const isHttps = (req) => req.headers['x-forwarded-proto'] === 'https' || req.secure || process.env.NODE_ENV === 'production';

function setCookie(req, res, value, maxAge) {
  const parts = [`${COOKIE}=${value}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAge}`];
  if (isHttps(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export async function startSession(req, res, userId) {
  const token = randomBytes(32).toString('base64url');
  await query(
    `INSERT INTO sessions (token_hash, user_id, user_agent, expires_at)
     VALUES ($1, $2, $3, now() + make_interval(days => $4))`,
    [hashToken(token), userId, String(req.headers['user-agent'] || '').slice(0, 200), SESSION_DAYS]
  );
  setCookie(req, res, token, SESSION_DAYS * 86400);
}

export async function endSession(req, res) {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (token) await query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(token)]);
  setCookie(req, res, '', 0);
}

export const publicUser = (u) => ({ id: u.id, email: u.email, name: u.name, role: u.role });

/* Lee la cookie y deja el usuario en req.user (o null) */
export async function loadUser(req, res, next) {
  req.user = null;
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (!token) return next();
  try {
    const { rows } = await query(
      `SELECT u.id, u.email, u.name, u.role, u.blocked
         FROM sessions s JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = $1 AND s.expires_at > now()`,
      [hashToken(token)]
    );
    if (rows[0] && !rows[0].blocked) req.user = rows[0];
    next();
  } catch (err) {
    next(err);
  }
}

export function requireUser(req, res, next) {
  if (!req.user) return next(new HttpError(401, 'Inicia sesión para continuar.'));
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) return next(new HttpError(401, 'Inicia sesión para continuar.'));
  if (req.user.role !== 'admin') return next(new HttpError(403, 'Solo para administradores.'));
  next();
}
