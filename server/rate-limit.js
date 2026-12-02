import { HttpError } from './http.js';

/* =========================================================
   Límite de peticiones por IP (en memoria).
   En Vercel cada instancia lleva su propia cuenta: frena abusos
   normales (crear cuentas en masa, probar contraseñas), que es
   lo que se busca aquí.
   ========================================================= */
const buckets = new Map();

const ipOf = (req) => String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim() || 'local';

export function rateLimit({ name, max, windowMs, message = 'Demasiadas peticiones. Espera un poco y vuelve a intentarlo.' }) {
  return (req, res, next) => {
    const now = Date.now();
    const key = `${name}:${ipOf(req)}`;
    let b = buckets.get(key);
    if (!b || b.reset <= now) {
      b = { count: 0, reset: now + windowMs };
      buckets.set(key, b);
    }
    b.count += 1;
    res.setHeader('RateLimit-Limit', String(max));
    res.setHeader('RateLimit-Remaining', String(Math.max(0, max - b.count)));
    if (b.count > max) {
      res.setHeader('Retry-After', String(Math.ceil((b.reset - now) / 1000)));
      return next(new HttpError(429, message));
    }
    // Limpieza de vez en cuando para no crecer sin fin
    if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset <= now) buckets.delete(k);
    next();
  };
}

/* Para las pruebas */
export const resetRateLimits = () => buckets.clear();
