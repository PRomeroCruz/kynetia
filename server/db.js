import pg from 'pg';
import { HttpError } from './http.js';

/* =========================================================
   Conexión a PostgreSQL
   La dirección va en la variable de entorno DATABASE_URL
   (archivo .env en local, Settings → Environment Variables en Vercel).
   ========================================================= */
let pool = null;

function getPool() {
  if (!pool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new HttpError(503, 'El servidor no tiene base de datos configurada (falta DATABASE_URL).');
    const local = /@(localhost|127\.0\.0\.1)(:|\/)/.test(url);
    pool = new pg.Pool({ connectionString: url, ssl: local ? false : { rejectUnauthorized: process.env.DATABASE_SSL !== 'no-verify' }, max: 5, idleTimeoutMillis: 10000 });
  }
  return pool;
}

export const query = (text, params = []) => getPool().query(text, params);

/* Ejecuta varias consultas como una sola: o se guardan todas o ninguna */
export async function transaction(fn) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
