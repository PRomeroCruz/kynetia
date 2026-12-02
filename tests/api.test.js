/* Pruebas de la API contra una base de datos de pruebas:
   TEST_DATABASE_URL=postgresql://... npm test
   (¡usa una base de datos vacía de pruebas, no la de verdad: se borran los usuarios!) */
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';

const URL_DB = process.env.TEST_DATABASE_URL;
const skip = !URL_DB && 'sin TEST_DATABASE_URL';
let server;
let base;
const jars = {};

async function call(who, method, path, body, headers = {}) {
  const h = { 'Content-Type': 'application/json', ...headers };
  if (jars[who]) h.Cookie = jars[who];
  const r = await fetch(base + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  const sc = r.headers.get('set-cookie');
  if (sc) jars[who] = sc.split(';')[0].endsWith('=') ? null : sc.split(';')[0];
  return [r.status, await r.json().catch(() => null)];
}

before(async () => {
  if (skip) return;
  process.env.DATABASE_URL = URL_DB;
  process.env.RATE_LIMIT = 'off';
  process.env.ADMIN_EMAIL = '';
  const { query } = await import('../server/db.js');
  await query(await readFile(new URL('../server/schema.sql', import.meta.url), 'utf8'));
  await query('TRUNCATE users CASCADE');
  const { createApp } = await import('../server/app.js');
  const app = createApp();
  server = http.createServer((req, res) => app(req, res, () => res.end()));
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
});

after(() => server?.close());

test('registro, sesión y datos aislados por usuario', { skip }, async () => {
  let [s, j] = await call('a', 'POST', '/api/auth/register', { email: 'Ana@Test.com', password: 'supersecreta', name: 'Ana' });
  assert.equal(s, 201);
  assert.equal(j.user.role, 'admin', 'el primer usuario es admin');
  [s] = await call('b', 'POST', '/api/auth/register', { email: 'ana@test.com', password: 'otraotra1', name: 'X' });
  assert.equal(s, 409, 'correo repetido');
  [s, j] = await call('b', 'POST', '/api/auth/register', { email: 'bea@test.com', password: 'beabea123', name: 'Bea' });
  assert.equal(j.user.role, 'user');
  const data = { settings: {}, workouts: [{ id: 'w', d: '2026-12-01', ex: [{ n: 'Curl martillo', sets: [{ kg: 14, r: 10 }] }] }], runs: [], body: [], food: {}, habits: {} };
  [s, j] = await call('a', 'PUT', '/api/data', { data, baseVersion: 0 });
  assert.equal(j.version, 1);
  [s, j] = await call('a', 'PUT', '/api/data', { data, baseVersion: 0 });
  assert.equal(s, 409, 'conflicto si otro dispositivo guardó antes');
  [s, j] = await call('b', 'GET', '/api/data');
  assert.equal(j.version, 0, 'Bea no ve los datos de Ana');
});

test('permisos de administración', { skip }, async () => {
  let [s] = await call('b', 'GET', '/api/admin/stats');
  assert.equal(s, 403);
  let j;
  [s, j] = await call('a', 'GET', '/api/admin/stats');
  assert.equal(j.totals.users, 2);
  [s, j] = await call('a', 'GET', '/api/admin/users?q=bea');
  const bea = j.users[0];
  [s, j] = await call('a', 'PATCH', `/api/admin/users/${bea.id}`, { resetPassword: true });
  assert.equal(j.tempPassword.length, 10);
  [s] = await call('b', 'POST', '/api/auth/login', { email: 'bea@test.com', password: j.tempPassword });
  assert.equal(s, 200, 'entra con la contraseña temporal');
});

test('bloqueo tras 5 intentos fallidos', { skip }, async () => {
  let s;
  for (let i = 0; i < 4; i += 1) [s] = await call('c', 'POST', '/api/auth/login', { email: 'ana@test.com', password: 'malmalmal' });
  assert.equal(s, 401);
  [s] = await call('c', 'POST', '/api/auth/login', { email: 'ana@test.com', password: 'malmalmal' });
  assert.equal(s, 429);
});
