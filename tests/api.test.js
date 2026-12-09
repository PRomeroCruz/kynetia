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

test('amigos: retos con marcador y privacidad por deporte', { skip }, async () => {
  const d = new Date().toLocaleDateString('sv-SE');
  let [s, j] = await call('d', 'POST', '/api/auth/register', { email: 'dani@test.com', password: 'danidani1', name: 'Dani' });
  await call('a', 'PUT', '/api/data', { data: { settings: { deportes: ['run'] }, runs: [{ id: 'r1', d, km: 10, min: 50 }] }, baseVersion: 0, force: true });
  await call('d', 'PUT', '/api/data', { data: { settings: { deportes: ['run'] }, runs: [{ id: 'r2', d, km: 4, min: 20 }] }, baseVersion: 0, force: true });
  // Amistad: Ana invita con el código de Dani y Dani acepta
  [s, j] = await call('d', 'GET', '/api/friends');
  await call('a', 'POST', '/api/friends', { to: j.code });
  [s, j] = await call('d', 'GET', '/api/friends');
  [s] = await call('d', 'POST', `/api/friends/${j.incoming[0].id}/accept`);
  assert.equal(s, 200);
  [s, j] = await call('a', 'GET', '/api/friends');
  const dani = j.friends[0].id;

  [s] = await call('a', 'POST', '/api/friends/challenges', { to: dani, metric: 'runKm', days: 7 });
  assert.equal(s, 201, 'Ana reta a Dani');
  [s] = await call('a', 'POST', '/api/friends/challenges', { to: dani, metric: 'inventado', days: 7 });
  assert.equal(s, 400, 'reto que no existe');
  [s] = await call('a', 'POST', '/api/friends/challenges', { to: dani, metric: 'runKm', days: 5 });
  assert.equal(s, 400, 'duración no permitida');
  [s] = await call('b', 'POST', '/api/friends/challenges', { to: dani, metric: 'sessions', days: 3 });
  assert.equal(s, 403, 'solo se reta a los amigos');

  [s, j] = await call('a', 'GET', '/api/friends');
  assert.equal(j.challenges[0].me, 10, 'marcador de Ana');
  assert.equal(j.challenges[0].them, 4, 'marcador de Dani');
  [s, j] = await call('d', 'GET', '/api/friends');
  assert.equal(j.challenges[0].me, 4, 'Dani ve su parte');
  [s, j] = await call('d', 'GET', '/api/live');
  assert.equal(j.friends.challenges.length, 1, 'el pulso en directo avisa del reto');

  // Privacidad: si Dani oculta la carrera, Ana deja de verla
  await call('d', 'PUT', '/api/data', { data: { settings: { deportes: ['run'], ocultarAmigos: ['run'] }, runs: [{ id: 'r2', d, km: 4, min: 20 }] }, baseVersion: 0, force: true });
  [s, j] = await call('a', 'GET', '/api/friends');
  assert.equal(j.friends[0].stats.run, null);
  assert.deepEqual(j.friends[0].stats.sports, []);

  // Cualquiera de los dos puede quitar el reto
  const id = j.challenges[0].id;
  [s] = await call('d', 'DELETE', `/api/friends/challenges/${id}`);
  [s, j] = await call('a', 'GET', '/api/friends');
  assert.equal(j.challenges.length, 0);
});

test('código de barras: valida el número antes de consultar la base de datos de productos', { skip }, async () => {
  let [s] = await call('a', 'GET', '/api/food/barcode/12ab');
  assert.equal(s, 400);
  [s] = await call('anon', 'GET', '/api/food/barcode/8410188012092');
  assert.equal(s, 401, 'hace falta sesión');
});
