/* Utilidades de fechas en formato AAAA-MM-DD, siempre en hora local. */

export const START = '2026-11-30'; // lunes de la semana 1 del plan
export const HYROX_DATE = '2027-04-14';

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
