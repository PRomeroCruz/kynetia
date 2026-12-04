/* =========================================================
   Otros deportes: se pueden meter en el plan («Otro deporte»)
   y apuntar en Entreno → Otros.
   met: gasto aproximado (MET) para el metabolismo
   min: duración típica de una sesión (minutos)
   ========================================================= */
export const OTHER_SPORTS = {
  padel: { n: 'Pádel', e: '🎾', met: 6, min: 75, tip: 'Partido o clase' },
  tenis: { n: 'Tenis', e: '🎾', met: 7, min: 75, tip: 'Partido o peloteo' },
  futbol: { n: 'Fútbol', e: '⚽', met: 8, min: 90, tip: 'Partido o entreno' },
  futsal: { n: 'Fútbol sala', e: '⚽', met: 8, min: 60, tip: 'Partido o entreno' },
  baloncesto: { n: 'Baloncesto', e: '🏀', met: 7, min: 75, tip: 'Partido o entreno' },
  balonmano: { n: 'Balonmano', e: '🤾', met: 8, min: 75, tip: 'Partido o entreno' },
  voley: { n: 'Vóley', e: '🏐', met: 4, min: 75, tip: 'Partido o entreno' },
  crossfit: { n: 'CrossFit / funcional', e: '🏋️', met: 8, min: 60, tip: 'WOD o clase' },
  boxeo: { n: 'Boxeo', e: '🥊', met: 9, min: 60, tip: 'Saco, técnica o sparring' },
  artesMarciales: { n: 'Artes marciales', e: '🥋', met: 8, min: 60, tip: 'Judo, karate, BJJ…' },
  escalada: { n: 'Escalada', e: '🧗', met: 7, min: 90, tip: 'Rocódromo o roca' },
  senderismo: { n: 'Senderismo', e: '🥾', met: 6, min: 150, tip: 'Ruta por montaña' },
  trail: { n: 'Trail running', e: '⛰️', met: 9, min: 75, tip: 'Carrera por montaña' },
  remo: { n: 'Remo / kayak', e: '🚣', met: 7, min: 60, tip: 'En agua o ergómetro' },
  yoga: { n: 'Yoga y movilidad', e: '🧘', met: 3, min: 45, tip: 'Sesión de yoga o estiramientos' },
  pilates: { n: 'Pilates', e: '🤸', met: 3.5, min: 50, tip: 'Clase de suelo o máquina' },
  patinaje: { n: 'Patinaje', e: '⛸️', met: 7, min: 60, tip: 'En línea o hielo' },
  surf: { n: 'Surf', e: '🏄', met: 5, min: 90, tip: 'Sesión en el agua' },
  esqui: { n: 'Esquí / snow', e: '⛷️', met: 6, min: 180, tip: 'Día de pistas' },
  baile: { n: 'Baile', e: '💃', met: 5, min: 60, tip: 'Clase o zumba' },
  golf: { n: 'Golf', e: '⛳', met: 4, min: 180, tip: 'Recorrido andando' },
  otro: { n: 'Otro deporte', e: '✨', met: 6, min: 60, tip: 'Lo que hagas' }
};

export const otherName = (k) => OTHER_SPORTS[k]?.n || 'Otro deporte';

/* Texto del plan: «Pádel · 75' (partido o clase)» */
export const otherSession = (k) => {
  const s = OTHER_SPORTS[k] || OTHER_SPORTS.otro;
  return `${s.n} · ${s.min}' (${s.tip.toLowerCase()})`;
};

/* Calorías aproximadas de una actividad: MET × kg × horas × intensidad */
export const activityKcal = (a, kg = 75) => {
  const s = OTHER_SPORTS[a?.s] || OTHER_SPORTS.otro;
  const k = a?.rpe ? 0.7 + (Number(a.rpe) / 10) * 0.6 : 1;
  return Math.round(s.met * kg * ((Number(a?.min) || 0) / 60) * k);
};
