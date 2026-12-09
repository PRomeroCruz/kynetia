/* =========================================================
   Importar una actividad GPX (Strava, Garmin, Coros, Apple…)
   Lee los puntos del recorrido y saca fecha, distancia, tiempo y desnivel.
   Sin librerías: el GPX es XML sencillo y basta con leer <trkpt>.
   ========================================================= */
import { toISO } from './dates.js';

const R = 6371; // radio de la Tierra en km
const rad = (x) => (x * Math.PI) / 180;
function haversine(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/* Devuelve { d, km, min, desnivel, name, sport } o lanza un Error con un mensaje claro */
export function parseGpx(text) {
  const xml = String(text || '');
  if (!/<gpx[\s>]/i.test(xml)) throw new Error('Ese archivo no es un GPX.');
  const pts = [];
  const re = /<trkpt\b([^>]*)>([\s\S]*?)<\/trkpt>|<trkpt\b([^>]*)\/>/gi;
  let m;
  while ((m = re.exec(xml))) {
    const attrs = m[1] || m[3] || '';
    const body = m[2] || '';
    const lat = Number(/lat="([-\d.]+)"/.exec(attrs)?.[1]);
    const lon = Number(/lon="([-\d.]+)"/.exec(attrs)?.[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const ele = Number(/<ele>([-\d.]+)<\/ele>/.exec(body)?.[1]);
    const time = /<time>([^<]+)<\/time>/.exec(body)?.[1];
    pts.push({ lat, lon, ele: Number.isFinite(ele) ? ele : null, t: time ? Date.parse(time) : null });
  }
  if (pts.length < 2) throw new Error('El GPX no tiene recorrido (puntos con posición).');

  let km = 0;
  let up = 0;
  for (let i = 1; i < pts.length; i += 1) {
    km += haversine(pts[i - 1], pts[i]);
    const dz = pts[i].ele != null && pts[i - 1].ele != null ? pts[i].ele - pts[i - 1].ele : 0;
    if (dz > 0) up += dz;
  }
  const times = pts.map((p) => p.t).filter(Number.isFinite);
  const min = times.length > 1 ? (times[times.length - 1] - times[0]) / 60000 : null;
  const start = times.length ? new Date(times[0]) : null;
  const name = /<trk>[\s\S]*?<name>([^<]*)<\/name>/i.exec(xml)?.[1]?.trim() || '';
  const type = (/<type>([^<]*)<\/type>/i.exec(xml)?.[1] || '').toLowerCase();
  const sport = /bik|cycl|ride|bici/.test(type + name.toLowerCase()) ? 'bike' : /run|carrera|correr/.test(type + name.toLowerCase()) ? 'run' : null;
  return {
    d: start ? toISO(start) : null,
    km: Math.round(km * 100) / 100,
    min: min ? Math.round(min * 10) / 10 : null,
    desnivel: Math.round(up),
    name,
    sport
  };
}
