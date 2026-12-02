/* =========================================================
   Lecciones de los antiguos: frases de filósofos y guerreros
   griegos y romanos (traducciones libres) y cómo aplicarlas
   al entreno. Rotan cada día.
   ========================================================= */
export const LESSONS = [
  { q: 'Lo que se interpone en el camino se convierte en el camino.', a: 'Marco Aurelio', l: 'Si hoy no puedes hacer la rutina entera, haz la mitad. El obstáculo también es entreno.', e: 'casco' },
  { q: 'La dificultad fortalece la mente, igual que el trabajo fortalece el cuerpo.', a: 'Séneca', l: 'La última serie, la que cuesta, es la que te cambia.', e: 'escudo' },
  { q: 'Ninguna gran cosa nace de golpe; ni siquiera un racimo de uvas o un higo.', a: 'Epicteto', l: 'Paciencia: 20 semanas de constancia ganan a cualquier semana heroica.', e: 'laurel' },
  { q: 'Primero dite qué quieres ser; después haz lo que tengas que hacer.', a: 'Epicteto', l: 'Mira tu objetivo y haz solo lo de hoy. Nada más.', e: 'casco' },
  { q: 'No es que tengamos poco tiempo, es que perdemos mucho.', a: 'Séneca', l: 'Una hora de gimnasio es el 4 % de tu día. Defiéndela.', e: 'escudo' },
  { q: 'Al amanecer, cuando te cueste levantarte, piensa: me levanto para hacer mi trabajo.', a: 'Marco Aurelio', l: 'No esperes a tener ganas. Empieza y las ganas llegan.', e: 'laurel' },
  { q: 'Vuelve con el escudo o sobre él.', a: 'Madres espartanas, según Plutarco', l: 'Termina lo que empiezas: la sesión, el plan, la temporada.', e: 'escudo' },
  { q: 'Ven a cogerlas.', a: 'Leónidas en las Termópilas, según Plutarco', l: 'Las excusas piden que te rindas. Tú contestas entrenando.', e: 'casco' },
  { q: 'No son las cosas las que nos perturban, sino lo que pensamos de ellas.', a: 'Epicteto', l: 'Un mal día de báscula es un dato, no un juicio. Sigue.', e: 'laurel' },
  { q: 'Nadie se baña dos veces en el mismo río.', a: 'Heráclito', l: 'Cada entreno te deja distinto. Por eso cuenta incluso el flojo.', e: 'escudo' },
  { q: 'Es una pena envejecer sin ver la fuerza y la belleza de las que es capaz tu cuerpo.', a: 'Sócrates, según Jenofonte', l: 'Tu mejor versión física no tiene fecha de caducidad.', e: 'casco' },
  { q: 'Mientras vivas, sigue aprendiendo a vivir.', a: 'Séneca', l: 'Revisa tu técnica: siempre hay algo que mejorar en cada ejercicio.', e: 'laurel' },
  { q: 'El gladiador toma su decisión en la arena.', a: 'Séneca', l: 'Los planes están bien; lo que cuenta es lo que haces en la sala.', e: 'escudo' },
  { q: 'Si algo es posible para otro ser humano, piensa que también está a tu alcance.', a: 'Marco Aurelio', l: 'Esa marca que admiras la consiguió alguien que empezó como tú.', e: 'casco' },
  { q: 'Mejor un día de esfuerzo que mil de lamentos.', a: 'Proverbio romano', l: 'Hoy no hace falta que sea perfecto. Hace falta que lo hagas.', e: 'laurel' }
];

const dayNumber = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);

/* Posición de la lección de hoy (rota cada día) */
export const lessonIndex = (offset = 0) => (((dayNumber() + offset) % LESSONS.length) + LESSONS.length) % LESSONS.length;

export const lessonOfDay = (offset = 0) => LESSONS[(((dayNumber() + offset) % LESSONS.length) + LESSONS.length) % LESSONS.length];
