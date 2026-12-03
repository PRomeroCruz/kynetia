/* =========================================================
   Lecciones de los antiguos: 36 frases de autores griegos y
   romanos (traducciones libres, con su fuente) y cómo aplicarlas
   al entreno. Cada una va con el dios que mejor la representa
   (g) y rotan cada día: 12 dioses × 3 lecciones.
   ========================================================= */
const BY_GOD = {
  zeus: [
    { q: 'Ningún hombre es libre si no es dueño de sí mismo.', a: 'Epicteto', s: 'Fragmentos', l: 'Hoy mandas tú, no las ganas: haz la sesión aunque el cuerpo pida sofá.' },
    { q: 'La primera y mejor de las victorias es vencerse a uno mismo.', a: 'Platón', s: 'Leyes', l: 'Tu rival de hoy es el tú de ayer. Supera una serie, un kilo o una repetición.' },
    { q: 'Primero dite qué quieres ser; después haz lo que tengas que hacer.', a: 'Epicteto', s: 'Disertaciones', l: 'Mira tu objetivo y haz solo lo de hoy. Nada más.' }
  ],
  atenea: [
    { q: 'Una vida sin examen no merece la pena ser vivida.', a: 'Sócrates', s: 'Platón, Apología', l: 'Mira tu historial de la semana: ¿qué subió, qué se estancó y por qué?' },
    { q: 'Lo que hay que aprender a hacer, lo aprendemos haciéndolo.', a: 'Aristóteles', s: 'Ética a Nicómaco', l: 'La técnica no se lee: se repite. Cuida cada repetición como si fuera la primera.' },
    { q: 'Si uno no sabe a qué puerto se dirige, ningún viento le es favorable.', a: 'Séneca', s: 'Cartas a Lucilio', l: 'Entrar al gimnasio sin plan es pasear. Abre tu rutina antes de empezar.' }
  ],
  heracles: [
    { q: 'Lo que se interpone en el camino se convierte en el camino.', a: 'Marco Aurelio', s: 'Meditaciones', l: 'Si hoy no puedes hacer la rutina entera, haz la mitad. El obstáculo también es entreno.' },
    { q: 'El gladiador toma su decisión en la arena.', a: 'Séneca', s: 'Cartas a Lucilio', l: 'Los planes están bien; lo que cuenta es lo que haces en la sala.' },
    { q: 'La gota horada la piedra.', a: 'Ovidio', s: 'Cartas del Ponto', l: 'Nadie cambia en una sesión. Cambias sumando sesiones normales, una tras otra.' }
  ],
  apolo: [
    { q: 'Conócete a ti mismo.', a: 'Templo de Apolo en Delfos', s: 'Inscripción', l: 'Apunta cómo te sientes: energía, sueño y agujetas te dicen cuándo apretar.' },
    { q: 'Nada en exceso.', a: 'Templo de Apolo en Delfos', s: 'Inscripción', l: 'Más no siempre es mejor. Respeta los descansos y las semanas de descarga.' },
    { q: 'Mente sana en cuerpo sano.', a: 'Juvenal', s: 'Sátiras', l: 'Entrenar también es dormir bien y comer bien. Hoy cuida los tres.' }
  ],
  ares: [
    { q: 'Ven a cogerlas.', a: 'Leónidas en las Termópilas', s: 'según Plutarco', l: 'Las excusas piden que te rindas. Tú contestas entrenando.' },
    { q: 'Pueden porque creen que pueden.', a: 'Virgilio', s: 'Eneida', l: 'Antes de la serie pesada, decide que la vas a sacar. Luego sácala.' },
    { q: 'La fortuna ayuda a los audaces.', a: 'Terencio', s: 'Formión', l: 'Prueba hoy ese peso que llevas semanas mirando, con buena técnica.' }
  ],
  artemisa: [
    { q: 'Ninguna gran cosa nace de golpe; ni siquiera un racimo de uvas o un higo.', a: 'Epicteto', s: 'Disertaciones', l: 'Paciencia: 20 semanas de constancia ganan a cualquier semana heroica.' },
    { q: 'Es mal plan el que no se puede cambiar.', a: 'Publilio Siro', s: 'Sentencias', l: '¿Hoy no llegas? Ajusta la sesión en vez de saltártela.' },
    { q: 'Quien está en todas partes no está en ninguna.', a: 'Séneca', s: 'Cartas a Lucilio', l: 'Un objetivo principal cada vez. Céntrate en él y deja lo demás en mantenimiento.' }
  ],
  poseidon: [
    { q: 'Sé como el promontorio contra el que rompen sin cesar las olas: él permanece firme.', a: 'Marco Aurelio', s: 'Meditaciones', l: 'Semana dura en el trabajo o en casa: tú mantén lo mínimo y no sueltes la racha.' },
    { q: 'El fuego prueba el oro; la adversidad, a los hombres fuertes.', a: 'Séneca', s: 'Sobre la providencia', l: 'Los últimos kilómetros y la última serie son donde se ve de qué estás hecho.' },
    { q: 'Nadie se baña dos veces en el mismo río.', a: 'Heráclito', s: 'Fragmentos', l: 'Cada entreno te deja distinto. Por eso cuenta incluso el flojo.' }
  ],
  hermes: [
    { q: 'No es que tengamos poco tiempo, es que perdemos mucho.', a: 'Séneca', s: 'Sobre la brevedad de la vida', l: 'Una hora de gimnasio es el 4 % de tu día. Defiéndela.' },
    { q: 'Aprovecha el día.', a: 'Horacio', s: 'Odas', l: 'No lo dejes para la tarde: lo primero que puedas hacer hoy, hazlo ya.' },
    { q: 'Huye el tiempo, que no se recupera.', a: 'Virgilio', s: 'Geórgicas', l: 'Descansos cronometrados: ni de más ni de menos. Usa el temporizador.' }
  ],
  nike: [
    { q: 'Vuelve con el escudo o sobre él.', a: 'Madres espartanas', s: 'según Plutarco', l: 'Termina lo que empiezas: la sesión, el plan, la temporada.' },
    { q: 'Cuanto más difícil es algo, más glorioso es.', a: 'Cicerón', s: 'Sobre los deberes', l: 'Lo que hoy cuesta es justo lo que mañana te hará sentir orgulloso.' },
    { q: 'Vence dos veces quien, en la victoria, se vence a sí mismo.', a: 'Publilio Siro', s: 'Sentencias', l: '¿Batiste un récord? Celébralo y vuelve al plan: no te pases mañana.' }
  ],
  hefesto: [
    { q: 'Delante de la virtud, los dioses inmortales pusieron el sudor.', a: 'Hesíodo', s: 'Trabajos y días', l: 'No hay atajo: lo que quieres está al otro lado del esfuerzo de hoy.' },
    { q: 'El trabajo no es ninguna deshonra; la inactividad sí lo es.', a: 'Hesíodo', s: 'Trabajos y días', l: 'Aunque sea un día suave, muévete: camina, estira o haz movilidad.' },
    { q: 'Mientras vivas, sigue aprendiendo a vivir.', a: 'Séneca', s: 'Cartas a Lucilio', l: 'Revisa tu técnica: siempre hay algo que mejorar en cada ejercicio.' }
  ],
  hera: [
    { q: 'Al amanecer, cuando te cueste levantarte, piensa: me levanto para hacer mi trabajo.', a: 'Marco Aurelio', s: 'Meditaciones', l: 'No esperes a tener ganas. Empieza y las ganas llegan.' },
    { q: 'Es una pena envejecer sin ver la fuerza y la belleza de las que es capaz tu cuerpo.', a: 'Sócrates', s: 'Jenofonte, Recuerdos de Sócrates', l: 'Tu mejor versión física no tiene fecha de caducidad.' },
    { q: 'Si algo es posible para otro ser humano, piensa que también está a tu alcance.', a: 'Marco Aurelio', s: 'Meditaciones', l: 'Esa marca que admiras la consiguió alguien que empezó como tú.' }
  ],
  hades: [
    { q: 'No son las cosas las que nos perturban, sino lo que pensamos de ellas.', a: 'Epicteto', s: 'Enquiridión', l: 'Un mal día de báscula es un dato, no un juicio. Sigue.' },
    { q: 'El dolor no es insoportable ni eterno si recuerdas sus límites.', a: 'Marco Aurelio', s: 'Meditaciones', l: 'La serie dura 40 segundos. El orgullo de haberla hecho, todo el día.' },
    { q: 'Sufrimos más a menudo en la imaginación que en la realidad.', a: 'Séneca', s: 'Cartas a Lucilio', l: 'El entreno que temes siempre es peor en tu cabeza. Empieza el calentamiento y verás.' }
  ]
};

/* Orden: una lección de cada dios por vuelta, para que no se repita el dios dos días seguidos */
const ORDER = ['zeus', 'atenea', 'heracles', 'apolo', 'ares', 'artemisa', 'poseidon', 'hermes', 'nike', 'hefesto', 'hera', 'hades'];
export const LESSONS = [0, 1, 2].flatMap((r) => ORDER.map((g) => ({ ...BY_GOD[g][r], g })));

const dayNumber = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);

/* Posición de la lección de hoy (rota cada día) */
export const lessonIndex = (offset = 0) => (((dayNumber() + offset) % LESSONS.length) + LESSONS.length) % LESSONS.length;

export const lessonOfDay = (offset = 0) => LESSONS[lessonIndex(offset)];
