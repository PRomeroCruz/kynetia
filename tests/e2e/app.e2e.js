/* =========================================================
   Prueba de la interfaz de principio a fin (como un usuario real):
   abre la app en Chromium, crea una cuenta, pasa la bienvenida y
   la guía, apunta datos, empieza y descarta un entreno, cierra
   sesión y vuelve a entrar.

   npm run test:e2e   (necesita DATABASE_URL de una base de datos de pruebas)
   ========================================================= */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { chromium } from 'playwright';

const DIST = resolve(process.env.DIST || 'dist');
const PORT = Number(process.env.E2E_PORT || 4610);
const URL = `http://localhost:${PORT}/`;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };

let server;
let browser;
const errors = [];

before(async () => {
  if (!process.env.DATABASE_URL) throw new Error('Falta DATABASE_URL (base de datos de pruebas)');
  process.env.RATE_LIMIT = 'off';
  const { createApp } = await import('../../server/app.js');
  const app = createApp();
  // La web compilada (dist) y la API en el mismo servidor, como en Vercel
  server = http.createServer((req, res) => {
    if (req.url.startsWith('/api')) return app(req, res);
    const path = req.url.split('?')[0];
    const file = join(DIST, path === '/' ? 'index.html' : path);
    readFile(file)
      .then((body) => {
        res.setHeader('Content-Type', TYPES[extname(file)] || 'application/octet-stream');
        res.end(body);
      })
      .catch(() => readFile(join(DIST, 'index.html')).then((b) => res.end(b)));
  });
  await new Promise((ok) => server.listen(PORT, ok));
  browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined, args: ['--no-sandbox'] });
});

after(async () => {
  await browser?.close();
  await new Promise((ok) => server?.close(ok));
});

async function newPage(viewport) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => r.status() >= 500 && errors.push(`${r.status()} ${r.url()}`));
  return page;
}

test('un usuario nuevo usa la app de principio a fin', { timeout: 120000 }, async () => {
  const email = `e2e-${Date.now()}@kynetia.test`;
  const page = await newPage({ width: 1280, height: 860 });

  // 1. Pantalla de acceso y registro
  await page.goto(URL);
  await page.getByRole('tab', { name: 'Crear cuenta' }).click();
  await page.locator('input[autocomplete="given-name"]').fill('Prueba');
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill('contraseña-segura-1');
  await page.locator('.auth-form input[type=checkbox]').check();
  await page.locator('.auth-form button.primary').click();

  // 2. Bienvenida: se salta
  await page.getByRole('button', { name: 'Saltar' }).click();

  // 3. Guía del primer uso: aparece y se recorre entera (va pasando por todas las secciones)
  await page.locator('.tour-card').waitFor();
  const steps = await page.locator('.tour-steps i').count();
  assert.ok(steps >= 10, `la guía tiene ${steps} pasos`);
  for (let i = 0; i < steps; i++) {
    await page.locator('.tour-card .btn.primary').click();
    await page.waitForTimeout(250);
  }
  await page.locator('.tour').waitFor({ state: 'detached' });
  await page.waitForURL(/#hoy$/);

  // 4. Hoy: preparación y agua
  const before = Number(await page.locator('.ready-num b').innerText());
  await page.locator('.ready-pick').first().getByRole('button', { name: '5' }).click();
  await page.locator('.ready-pick').nth(1).getByRole('button', { name: '1' }).click();
  const afterScore = Number(await page.locator('.ready-num b').innerText());
  assert.ok(afterScore > before, `la preparación sube al marcar energía 5 y agujetas 1 (${before} → ${afterScore})`);
  await page.locator('.mission li', { hasText: 'Agua' }).getByRole('button', { name: 'Añadir vaso' }).click();
  await page.locator('.mission li', { hasText: '1 /' }).first().waitFor();

  // 5. Entreno: empezar, marcar una serie y descartar (con confirmación)
  await page.goto(`${URL}#entreno`);
  const card = page.locator('.routine-card').first();
  if ((await card.getAttribute('open')) === null) await card.locator('summary').click();
  await card.getByRole('button', { name: 'Empezar' }).click();
  await page.locator('.workout-bar').waitFor();
  await page.getByRole('button', { name: /Marcar serie 1 como hecha/ }).first().click();
  await page.getByRole('button', { name: 'Descartar' }).first().click();
  await page.locator('[role=alertdialog]').waitFor();
  await page.locator('[role=alertdialog] .btn.danger-solid').click();
  await page.locator('.workout-bar').waitFor({ state: 'detached' });

  // 6. Comida abre
  await page.goto(`${URL}#comida`);
  await page.getByRole('heading', { name: 'Diario' }).waitFor();
  await page.getByRole('button', { name: 'Abrir Asistente de dieta' }).waitFor({ state: 'attached' });

  // 7. Los datos se guardan en el servidor: cerrar sesión y volver a entrar
  await page.waitForTimeout(1500);
  await page.goto(`${URL}#perfil`);
  await page.getByRole('tab', { name: 'Datos y copia' }).click();
  await page.getByRole('button', { name: 'Cerrar sesión' }).first().click();
  const confirm = page.locator('[role=alertdialog] button', { hasText: 'Cerrar sesión' });
  if (await confirm.count()) await confirm.click();
  await page.locator('.auth-form').waitFor();
  await page.locator('input[type=email]').fill(email);
  await page.locator('input[type=password]').fill('contraseña-segura-1');
  await page.locator('.auth-form button.primary').click();
  await page.goto(`${URL}#hoy`);
  await page.locator('.mission li', { hasText: '1 /' }).first().waitFor();

  assert.deepEqual(errors, [], 'sin errores de la página ni del servidor');
});
