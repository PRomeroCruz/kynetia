/* =========================================================
   Claves para los avisos (fin del descanso, recordatorios):
     npm run push:keys
   - Genera las claves VAPID y un CRON_SECRET.
   - Las añade a tu .env si aún no están (nunca sobrescribe).
   - Te imprime el bloque para pegarlo de una vez en Vercel:
     Settings → Environment Variables → pega el bloque en «Key».
   ========================================================= */
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const envPath = join(root, '.env');
const current = existsSync(envPath) ? readFileSync(envPath, 'utf8') : '';
const has = (k) => new RegExp(`^${k}=.+`, 'm').test(current);
const read = (k) => current.match(new RegExp(`^${k}=(.+)$`, 'm'))?.[1]?.trim();

let pub = read('VAPID_PUBLIC_KEY');
let priv = read('VAPID_PRIVATE_KEY');
let cron = read('CRON_SECRET');
const added = [];

if (!pub || !priv) {
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const jwk = privateKey.export({ format: 'jwk' });
  pub = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, 'base64url'), Buffer.from(jwk.y, 'base64url')]).toString('base64url');
  priv = jwk.d;
  added.push(`VAPID_PUBLIC_KEY=${pub}`, `VAPID_PRIVATE_KEY=${priv}`);
}
if (!cron) {
  cron = randomBytes(24).toString('base64url');
  added.push(`CRON_SECRET=${cron}`);
}

if (added.length) {
  // Quita las líneas vacías con esos nombres (las que vienen de .env.example) y añade las nuevas al final
  const base = current.replace(/^(VAPID_PUBLIC_KEY|VAPID_PRIVATE_KEY|CRON_SECRET)=\s*$\n?/gm, '').replace(/\n*$/, '\n');
  writeFileSync(envPath, `${current ? base : ''}\n# Avisos push (npm run push:keys)\n${added.join('\n')}\n`);
  console.log(`✔ Añadidas a tu .env: ${added.map((l) => l.split('=')[0]).join(', ')}`);
} else {
  console.log('✔ Tu .env ya tenía las claves. Uso esas.');
}

console.log(`
Ahora en Vercel (Project → Settings → Environment Variables):
pega este bloque entero en el campo «Key» (Vercel separa las 3 variables solo),
marca Production, Preview y Development, y pulsa Save. Después: Deployments → Redeploy.

----------------------------------------------------------------
VAPID_PUBLIC_KEY=${pub}
VAPID_PRIVATE_KEY=${priv}
CRON_SECRET=${cron}
----------------------------------------------------------------

No compartas la clave privada ni el CRON_SECRET con nadie.`);
