/* Utilidades de fechas en formato AAAA-MM-DD, siempre en hora local. */

/* Fechas del plan: cambian según la prueba que prepare cada usuario (setEvent) */
export let START = '2026-11-30'; // lunes de la semana 1 del plan
export let HYROX_DATE = '2027-04-14'; // día de la prueba
export let EVENT = { tipo: 'hyrox', nombre: 'HYROX Málaga', fecha: HYROX_DATE, real: true };
/* Si la prueba está a menos de 20 semanas, tu plan dura las semanas que quedan:
   se salta las primeras del plan base y tú lo ves como «semana 1 de N». */
export let OFFSET = 0; // semanas del plan base que te saltas
export let TOTAL = 20; // semanas de tu plan
export let PLAN_START = START; // lunes de tu semana 1

/* Número de semana que ve el usuario (1…TOTAL) a partir de la semana interna (1…20) */
export const userWeek = (w) => w - OFFSET;
/* Texto «Semana 3 de 10», o null si no estás dentro del plan */
export const weekLabel = (w) => (w > OFFSET && w <= 20 ? `Semana ${w - OFFSET} de ${TOTAL}` : null);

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
export function setEvent(ev, created) {
  const e = ev && ev.tipo ? ev : DEFAULT_EVENT;
  OFFSET = 0;
  TOTAL = 20;
  if (e.tipo === 'ninguna') {
    START = mondayOf(e.inicio || today());
    HYROX_DATE = addDays(START, 19 * 7 + 6);
    EVENT = { tipo: 'ninguna', nombre: 'Fin del ciclo', fecha: HYROX_DATE, real: false };
    PLAN_START = START;
    return;
  }
  const fecha = e.fecha || DEFAULT_EVENT.fecha;
  START = addDays(mondayOf(fecha), -19 * 7);
  HYROX_DATE = fecha;
  EVENT = { tipo: e.tipo, nombre: e.nombre || EVENT_TYPES[e.tipo] || 'Tu prueba', fecha, real: true };
  // Empiezas la semana en que creaste el plan (o elegiste la prueba), no 20 semanas antes
  const inicio = e.inicio || created;
  if (inicio) {
    const first = Math.floor(diffDays(START, mondayOf(inicio)) / 7) + 1;
    if (first > 1 && first <= 20) {
      OFFSET = first - 1;
      TOTAL = 20 - OFFSET;
    }
  }
  PLAN_START = addDays(START, OFFSET * 7);
}
