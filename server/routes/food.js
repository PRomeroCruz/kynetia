import express from 'express';
import { handle, HttpError } from '../http.js';
import { requireUser } from '../auth.js';
import { offToFood } from '../../src/lib/openfood.js';

/* =========================================================
   Código de barras → alimento, con la base de datos abierta
   Open Food Facts. Se pide desde el servidor para identificarnos
   (lo piden en sus normas) y guardar en memoria lo ya buscado.
   ========================================================= */
const router = express.Router();
const cache = new Map();
const CACHE_MAX = 500;

router.get(
  '/barcode/:code',
  requireUser,
  handle(async (req, res) => {
    const code = String(req.params.code || '');
    if (!/^\d{8,14}$/.test(code)) throw new HttpError(400, 'El código de barras no es válido.');
    if (cache.has(code)) return res.json(cache.get(code));
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7000);
    let body;
    try {
      const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,product_name_es,brands,quantity,serving_quantity,nutriments`, {
        headers: { 'User-Agent': 'Kynetia/1.24 (https://kynetia.vercel.app)' },
        signal: ctrl.signal
      });
      if (r.status === 404) body = { status: 0 };
      else if (!r.ok) throw new Error(`HTTP ${r.status}`);
      else body = await r.json();
    } catch {
      throw new HttpError(502, 'No se ha podido consultar la base de datos de productos. Prueba en un rato.');
    } finally {
      clearTimeout(timer);
    }
    const food = body?.status === 1 ? offToFood(body.product, code) : null;
    const out = food ? { found: true, food } : { found: false, partial: body?.status === 1 };
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
    cache.set(code, out);
    res.json(out);
  })
);

export default router;
