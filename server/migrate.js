/* Crea las tablas en la base de datos: npm run db:setup */
import { readFile } from 'node:fs/promises';
import pg from 'pg';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('Falta DATABASE_URL. Ponla en el archivo .env (mira .env.example).');
  process.exit(1);
}
const local = /@(localhost|127\.0\.0\.1)(:|\/)/.test(url);
const client = new pg.Client({ connectionString: url, ssl: local ? false : { rejectUnauthorized: process.env.DATABASE_SSL !== 'no-verify' } });
const sql = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
await client.connect();
await client.query(sql);
// La antigua cuenta de demostración ya no existe: se borra con todos sus datos
const { rowCount } = await client.query("DELETE FROM users WHERE email = 'demo@kynetia.app'");
if (rowCount) console.log('Cuenta de demostración borrada con todos sus datos ✔');
await client.end();
console.log('Base de datos lista ✔');
