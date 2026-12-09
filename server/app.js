import express from 'express';
import authRoutes from './routes/auth.js';
import dataRoutes from './routes/data.js';
import adminRoutes from './routes/admin.js';
import pushRoutes, { cron, cronEvening, cronMorning } from './routes/push.js';
import liveRoutes from './routes/live.js';
import friendRoutes from './routes/friends.js';
import foodRoutes from './routes/food.js';
import { loadUser } from './auth.js';
import { HttpError } from './http.js';
import { rateLimit } from './rate-limit.js';

/* =========================================================
   API de Kynetia (Express)
   Todas las rutas empiezan por /api. La usa Vite en local y
   Vercel en producción (api/index.js).
   ========================================================= */
// Todas las fechas del servidor («hoy», retos, avisos) en hora de España, aunque Vercel funcione en UTC
process.env.TZ = 'Europe/Madrid';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  // Las peticiones que cambian datos solo se aceptan desde la propia web
  app.use('/api', (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const origin = req.headers.origin;
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    if (origin && new URL(origin).host !== host) return next(new HttpError(403, 'Origen no permitido.'));
    next();
  });

  // Límites por IP: generales y más estrictos en el acceso
  const MIN = 60 * 1000;
  const off = process.env.RATE_LIMIT === 'off';
  if (!off) {
    app.use('/api', rateLimit({ name: 'api', max: 300, windowMs: MIN }));
    app.use('/api/auth/login', rateLimit({ name: 'login', max: 20, windowMs: 15 * MIN, message: 'Demasiados intentos de entrar. Espera 15 minutos.' }));
    app.use('/api/auth/register', rateLimit({ name: 'register', max: 5, windowMs: 60 * MIN, message: 'Se han creado demasiadas cuentas desde aquí. Prueba dentro de una hora.' }));
    app.use('/api/auth/forgot', rateLimit({ name: 'forgot', max: 5, windowMs: 60 * MIN, message: 'Ya has pedido varios enlaces. Prueba dentro de una hora.' }));
  }

  app.use('/api', express.json({ limit: '5mb' }));
  app.use('/api', loadUser);

  app.get('/api/health', (req, res) => res.json({ ok: true, db: !!process.env.DATABASE_URL }));
  app.use('/api/auth', authRoutes);
  app.use('/api/data', dataRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/push', pushRoutes);
  app.use('/api/live', liveRoutes);
  app.use('/api/friends', friendRoutes);
  app.use('/api/food', foodRoutes);
  app.get('/api/cron/reminders', cron);
  app.get('/api/cron/morning', cronMorning);
  app.get('/api/cron/evening', cronEvening);
  app.use('/api', (req, res) => res.status(404).json({ error: 'Esa ruta de la API no existe.' }));

  // Errores: mensaje claro para el usuario; los inesperados se registran
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Los datos son demasiado grandes.' });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Petición no válida.' });
    const status = err.status && err.status < 600 ? err.status : 500;
    if (status >= 500 && status !== 503) console.error('[api]', err);
    res.status(status).json({ error: status === 500 ? 'Error en el servidor. Inténtalo de nuevo.' : err.message });
  });

  return app;
}

export default createApp();
