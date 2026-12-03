import { LESSONS } from './lessons.js';

/* =========================================================
   Frases que rotan en el panel de Hoy. Cada deporte tiene las
   suyas; además entran las de los clásicos (lessons.js).
   ========================================================= */
export const QUOTES = {
  gym: [
    'La barra no sabe qué día has tenido. Solo sabe si has venido.',
    'Una repetición más que la semana pasada también es progresar.',
    'La técnica primero; el peso ya llegará solo.',
    'No hace falta que sea tu mejor sesión. Hace falta que la hagas.',
    'El músculo se construye en la sala y se termina en la cocina y en la cama.',
    'Apunta tus series: lo que se mide, mejora.',
    'Hoy toca hacerlo bien, no hacerlo mucho.',
    'La última serie es la que cambia las cosas. Hazla con cabeza.',
    'Constancia antes que intensidad: cuatro días buenos valen más que uno heroico.',
    'Fuerte no es quien más levanta, sino quien vuelve el lunes siguiente.'
  ],
  run: [
    'Corre suave los días suaves para poder correr fuerte los días fuertes.',
    'Cada kilómetro que sumas hoy lo notarás el día de la carrera.',
    'Si puedes hablar mientras corres, vas al ritmo que te hace mejor.',
    'Las series duelen un rato; la satisfacción dura toda la semana.',
    'No corras contra el reloj de otro. Corre contra el tuyo de ayer.',
    'El primer kilómetro miente. Dale tiempo a tus piernas.',
    'La tirada larga no se corre rápido, se corre entera.',
    'Zapatillas puestas, puerta abierta: lo más difícil ya está hecho.',
    'Correr es poner un pie delante del otro muchas veces. Hoy, unas cuantas más.',
    'El ritmo se entrena; la constancia se elige.'
  ],
  bike: [
    'Cadencia alta, hombros sueltos: deja que las piernas hagan el trabajo.',
    'La salida larga se gana comiendo y bebiendo antes de tener hambre o sed.',
    'Los repechos se suben con la cabeza antes que con las piernas.',
    'Rueda suave los días suaves; los intervalos ya pedirán todo lo demás.',
    'Cada pedalada redonda es energía que no pierdes.',
    'El viento en contra hoy es fuerza a favor mañana.',
    'Revisa ruedas y frenos: la mejor salida es la que acaba bien.',
    'No hay mal tiempo para la bici, solo ropa mal elegida.',
    'Mantén un ritmo que puedas sostener una hora más. Así se hace fondo.',
    'Las piernas se cansan; la constancia no.'
  ],
  swim: [
    'En el agua gana quien se desliza, no quien más brazadas da.',
    'Brazada larga, patada corta, respiración tranquila.',
    'Cuenta tus brazadas por largo: si bajan, estás nadando mejor.',
    'La técnica en natación vale más que la fuerza. Cuídala en cada largo.',
    'Respira antes de necesitarlo y el agua deja de pelearte.',
    'Un largo más que la semana pasada. Así se nada lejos.',
    'Codo alto y cabeza quieta: el cuerpo sigue a la cabeza.',
    'Las series cortas te hacen rápido; las largas te hacen fuerte.',
    'El agua no regala nada, pero tampoco olvida lo que entrenas.',
    'Calienta bien: los primeros 200 m preparan los 2.000 siguientes.'
  ],
  hyrox: [
    'En HYROX no gana el más fuerte, gana el que mejor sostiene el ritmo.',
    'Ocho kilómetros y ocho estaciones: entrénalo por partes y júntalo al final.',
    'Las transiciones también se entrenan. Sal de cada estación corriendo.',
    'El trineo se empuja con las piernas y se aguanta con la cabeza.',
    'Ritmo de carrera que puedas repetir ocho veces, no una.',
    'Los wall balls del final se ganan en los entrenos de hoy.',
    'Que la estación te encuentre respirando, no ahogado: regula antes.',
    'Cada ronda de hoy es un minuto menos el día de la prueba.',
    'Fuerza y fondo a la vez: por eso cuesta, y por eso merece la pena.',
    'No pienses en la línea de meta; piensa en la siguiente estación.'
  ]
};

export const SPORT_LABEL = { gym: 'Gimnasio', run: 'Carrera', bike: 'Ciclismo', swim: 'Natación', hyrox: 'HYROX' };

/**
 * Lista de frases para rotar: las del deporte que toca hoy pesan el doble,
 * después las de tus otros deportes y unas cuantas de los clásicos.
 * @param {string[]} sports deportes del usuario
 * @param {string[]} todaySports deportes que tocan hoy
 */
export function quotePool(sports = [], todaySports = []) {
  const pool = [];
  const add = (k, times = 1) => {
    if (!QUOTES[k]) return;
    for (let i = 0; i < times; i += 1) QUOTES[k].forEach((q, j) => pool.push({ q, a: SPORT_LABEL[k], key: `${k}${j}` }));
  };
  const mine = sports.length ? sports : ['gym'];
  mine.forEach((k) => add(k, todaySports.includes(k) ? 2 : 1));
  todaySports.filter((k) => !mine.includes(k)).forEach((k) => add(k, 2));
  LESSONS.forEach((l, i) => i % 3 === 0 && pool.push({ q: l.q, a: l.a, key: `c${i}` }));
  return pool;
}

/* Siguiente frase al azar, que no sea la misma (ni del mismo texto) que la anterior */
export function nextQuote(pool, prev) {
  if (!pool.length) return null;
  const options = pool.filter((x) => x.q !== prev?.q);
  return options[Math.floor(Math.random() * options.length)] || pool[0];
}
