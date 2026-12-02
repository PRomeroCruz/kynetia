/* Utilidades de fechas en formato AAAA-MM-DD, siempre en hora local. */

/* Fechas del plan: cambian según la prueba que prepare cada usuario (setEvent) */
export let START = '2026-11-30'; // lunes de la semana 1 del plan
export let HYROX_DATE = '2027-04-14'; // día de la prueba
export let EVENT = { tipo: 'hyrox', nombre: 'HYROX Málaga', fecha: HYROX_DATE, real: true };

export const toISO = (date) =>
  new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export const parseISO = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const today = () => toISO(new Date());

export const addDays = (s, n) => {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
};

export const diffDays = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);

export const weekOf = (s) => Math.floor(diffDays(START, s) / 7) + 1;

export const formatLong = (s) =>
  parseISO(s).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

export const greeting = (hour = new Date().getHours()) =>
  hour < 6 ? 'Buenas noches' : hour < 14 ? 'Buenos días' : hour < 21 ? 'Buenas tardes' : 'Buenas noches';

/* Día de la semana: 0 = lunes … 6 = domingo */
export const dowOf = (s) => (parseISO(s).getDay() + 6) % 7;

export const weekStart = (w) => addDays(START, (w - 1) * 7);

export const formatShort = (s) => parseISO(s).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });

export const DAY_NAMES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

/* Lunes de la semana de una fecha */
export const mondayOf = (s) => addDays(s, -dowOf(s));

export const EVENT_TYPES = {
  ninguna: 'Ninguna: solo entrenar',
  '10k': 'Carrera de 10 km',
  media: 'Media maratón',
  ciclismo: 'Marcha ciclista',
  hyrox: 'HYROX',
  otra: 'Otra prueba'
};

export const DEFAULT_EVENT = { tipo: 'hyrox', nombre: 'HYROX Málaga', fecha: '2027-04-14' };

/**
 * Prepara el plan para la prueba del usuario.
 * La semana 20 es la de la prueba, así que el plan empieza 19 semanas antes.
 * Sin prueba, el ciclo de 20 semanas empieza el lunes que eligió.
 */
export function setEvent(ev) {
  const e = ev && ev.tipo ? ev : DEFAULT_EVENT;
  if (e.tipo === 'ninguna') {
    START = mondayOf(e.inicio || today());
    HYROX_DATE = addDays(START, 19 * 7 + 6);
    EVENT = { tipo: 'ninguna', nombre: 'Fin del ciclo', fecha: HYROX_DATE, real: false };
    return;
  }
  const fecha = e.fecha || DEFAULT_EVENT.fecha;
  START = addDays(mondayOf(fecha), -19 * 7);
  HYROX_DATE = fecha;
  EVENT = { tipo: e.tipo, nombre: e.nombre || EVENT_TYPES[e.tipo] || 'Tu prueba', fecha, real: true };
}
