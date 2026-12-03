import express from 'express';
import { query, transaction } from '../db.js';
import { HttpError, handle } from '../http.js';
import { requireUser } from '../auth.js';

const router = express.Router();
router.use(requireUser);

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const num = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : null);
const list = (v) => (Array.isArray(v) ? v : []);

/* Saca de los datos de la app las filas de las tablas relacionales */
export function toRows(data) {
  const workouts = [];
  const sets = [];
  list(data.workouts).forEach((w) => {
    if (!w?.id || !DAY.test(w.d)) return;
    let total = 0;
    let pos = 0;
    let volume = 0;
    list(w.ex).forEach((x) =>
      list(x?.sets).forEach((s) => {
        const kg = num(s?.kg);
        const reps = num(s?.r);
        total += 1;
        volume += (kg || 0) * (reps || 0);
        sets.push({ workout_id: String(w.id), position: pos++, exercise: String(x.n || '').slice(0, 80), kg, reps: reps === null ? null : Math.round(reps) });
      })
    );
    workouts.push({ id: String(w.id), day: w.d, routine: w.rut ? String(w.rut).slice(0, 40) : null, duration_s: num(w.dur) && Math.round(w.dur), sets: total, volume_kg: Math.round(volume * 10) / 10 });
  });
  const runs = list(data.runs)
    .filter((r) => r?.id && DAY.test(r.d))
    .map((r) => ({ id: String(r.id), day: r.d, kind: r.t ? String(r.t).slice(0, 30) : null, km: num(r.km), minutes: num(r.min) }));
  const weights = [...new Map(list(data.body).filter((b) => DAY.test(b?.d) && num(b.peso)).map((b) => [b.d, { day: b.d, kg: num(b.peso) }])).values()];
  const nutrition = Object.entries(data.food && typeof data.food === 'object' ? data.food : {})
    .filter(([d, items]) => DAY.test(d) && list(items).filter((i) => !i?.planned).length)
    .map(([d, items]) => {
      const t = list(items).filter((i) => !i?.planned).reduce((a, i) => ({ k: a.k + (num(i?.k) || 0), p: a.p + (num(i?.p) || 0), c: a.c + (num(i?.c) || 0), f: a.f + (num(i?.f) || 0) }), { k: 0, p: 0, c: 0, f: 0 });
      return { day: d, kcal: Math.round(t.k), protein: Math.round(t.p), carbs: Math.round(t.c), fat: Math.round(t.f) };
    });
  return { workouts, sets, runs, weights, nutrition };
}

/* Rellena las tablas relacionales del usuario (borra y vuelve a escribir) */
export async function mirror(userId, data) {
  const r = toRows(data);
  await transaction(async (db) => {
    await db.query('DELETE FROM workouts WHERE user_id = $1', [userId]);
    await db.query('DELETE FROM runs WHERE user_id = $1', [userId]);
    await db.query('DELETE FROM body_weights WHERE user_id = $1', [userId]);
    await db.query('DELETE FROM daily_nutrition WHERE user_id = $1', [userId]);
    await db.query(
      `INSERT INTO workouts (user_id, id, day, routine, duration_s, sets, volume_kg)
       SELECT $1, id, day, routine, duration_s, sets, volume_kg
         FROM jsonb_to_recordset($2::jsonb) AS x(id text, day date, routine text, duration_s int, sets int, volume_kg numeric)`,
      [userId, JSON.stringify(r.workouts)]
    );
    await db.query(
      `INSERT INTO workout_sets (user_id, workout_id, position, exercise, kg, reps)
       SELECT $1, workout_id, position, exercise, kg, reps
         FROM jsonb_to_recordset($2::jsonb) AS x(workout_id text, position int, exercise text, kg numeric, reps int)`,
      [userId, JSON.stringify(r.sets)]
    );
    await db.query(
      `INSERT INTO runs (user_id, id, day, kind, km, minutes)
       SELECT $1, id, day, kind, km, minutes
         FROM jsonb_to_recordset($2::jsonb) AS x(id text, day date, kind text, km numeric, minutes numeric)`,
      [userId, JSON.stringify(r.runs)]
    );
    await db.query(
      `INSERT INTO body_weights (user_id, day, kg)
       SELECT $1, day, kg FROM jsonb_to_recordset($2::jsonb) AS x(day date, kg numeric)`,
      [userId, JSON.stringify(r.weights)]
    );
    await db.query(
      `INSERT INTO daily_nutrition (user_id, day, kcal, protein, carbs, fat)
       SELECT $1, day, kcal, protein, carbs, fat
         FROM jsonb_to_recordset($2::jsonb) AS x(day date, kcal int, protein int, carbs int, fat int)`,
      [userId, JSON.stringify(r.nutrition)]
    );
  });
}

/* Descargar los datos guardados en la cuenta */
/* Solo el número de versión: lo consultan los dispositivos cada poco para saber si hay cambios */
router.get(
  '/version',
  handle(async (req, res) => {
    const { rows } = await query('SELECT version FROM user_data WHERE user_id = $1', [req.user.id]);
    res.json({ version: rows[0]?.version || 0 });
  })
);

router.get(
  '/',
  handle(async (req, res) => {
    const { rows } = await query('SELECT data, version, updated_at FROM user_data WHERE user_id = $1', [req.user.id]);
    if (!rows[0]) return res.json({ data: null, version: 0, updatedAt: null });
    res.json({ data: rows[0].data, version: rows[0].version, updatedAt: rows[0].updated_at });
  })
);

/**
 * Guardar los datos. `baseVersion` es la versión sobre la que se hicieron
 * los cambios: si en el servidor hay una más nueva (otro dispositivo),
 * se responde 409 con los datos del servidor, salvo que llegue `force`.
 */
router.put(
  '/',
  handle(async (req, res) => {
    const { data, baseVersion = 0, force = false } = req.body || {};
    if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.settings !== 'object') {
      throw new HttpError(400, 'Los datos no tienen el formato de Kynetia.');
    }
    const { rows } = await query(
      `INSERT INTO user_data (user_id, data, version) VALUES ($1, $2::jsonb, 1)
       ON CONFLICT (user_id) DO UPDATE
          SET data = EXCLUDED.data, version = user_data.version + 1, updated_at = now()
        WHERE user_data.version = $3 OR $4
       RETURNING version, updated_at`,
      [req.user.id, JSON.stringify(data), Number(baseVersion) || 0, !!force]
    );
    if (!rows[0]) {
      const current = await query('SELECT data, version, updated_at FROM user_data WHERE user_id = $1', [req.user.id]);
      const c = current.rows[0];
      return res.status(409).json({ error: 'Hay cambios más nuevos guardados desde otro dispositivo.', data: c.data, version: c.version, updatedAt: c.updated_at });
    }
    await mirror(req.user.id, data);
    res.json({ version: rows[0].version, updatedAt: rows[0].updated_at });
  })
);

export default router;
