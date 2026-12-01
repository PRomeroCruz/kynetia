/* =========================================================
   Plan de 20 semanas para el HYROX Málaga
   ========================================================= */

export const PHASES = [{n:'Base',a:1,b:8,tip:'Construye el motor: corre siempre a ritmo de poder hablar y céntrate en sumar repeticiones en el gimnasio.'},{n:'Construcción',a:9,b:12,tip:'Pasas de 5 a 8-10 km. Los viernes, encadena las estaciones en circuito sin descanso.'},{n:'Específico Hyrox',a:13,b:18,tip:'Aprende a correr cansado: rondas de 1 km + estación. En el gimnasio, una serie menos por ejercicio.'},{n:'Afinar',a:19,b:19,tip:'Mitad de volumen, algo de intensidad. Duerme mucho y come bien de hidratos.'},{n:'Semana de carrera',a:20,b:20,tip:'Nada nuevo esta semana. Sal suave, revisa el material y disfruta.'}];

/* Semanas de descarga: una serie menos por ejercicio */
export const DELOAD = [4,12,16];

/* Carrera por semana: [martes, jueves, viernes (rondas Hyrox), sábado] */
export const RUNS = [null,
['6 × (2\' trote + 1\' andando)','6 × (2\' + 1\')','','8 × (2\' + 1\')'],
['8 × (2\' + 1\')','8 × (2\' + 1\')','','8 × (2\' + 1\')'],
['5 × (4\' + 1\')','5 × (4\' + 1\')','','4 × (6\' + 1\')'],
['4 × (4\' + 1\')','4 × (4\' + 1\')','','4 × (5\' + 1\')'],
['3 × (8\' + 1\')','3 × (8\' + 1\')','','2 × (12\' + 1\')'],
['3 × (9\' + 1\')','3 × (9\' + 1\')','','2 × (15\' + 1\')'],
['20\' seguidos','22\' seguidos','','25\' seguidos'],
['25\' seguidos','25\' seguidos','','30\' seguidos (≈5 km)'],
['30\' suave','30\' con 6 × 1\' rápido','','6 km suave'],
['30\' suave','35\' con 6 × 1\' rápido','','7 km suave'],
['35\' suave','35\' con 8 × 1\' rápido','','8 km suave'],
['25\' suave','30\' suave','','6 km suave'],
['5 × 1 km ritmo Hyrox (2\' desc.)','35\' suave','4 rondas 1 km + estación','8 km suave'],
['6 × 1 km ritmo Hyrox','40\' suave','4 rondas 1 km + estación','9 km suave'],
['6 × 1 km ritmo Hyrox','40\' suave','6 rondas 1 km + estación','10 km suave'],
['4 × 1 km ritmo Hyrox','30\' suave','4 rondas 1 km + estación','7 km suave'],
['7 × 1 km ritmo Hyrox','40\' suave','Simulación completa (8 rondas)','10 km suave'],
['6 × 1 km ritmo Hyrox','40\' suave','6 rondas 1 km + estación','9 km suave'],
['4 × 1 km ritmo Hyrox','30\' suave','3 rondas suaves','6 km suave'],
['20\' suave + 3 aceleraciones','Descanso','HYROX MÁLAGA','—']];

/* Km aproximados del plan por semana (índice = semana) */
export const KM_PLAN = [0,5,6,7,6,8,9,10,11,14,16,18,13,24,26,28,19,30,27,17,4];

/* Rutinas de gimnasio: [ejercicio, series, repeticiones] */
export const ROUTINES = {
A:{n:'Pierna',ex:[['Sentadilla hack',4,'6-8'],['Peso muerto rumano',3,'8'],['Zancada búlgara',3,'8-10'],['Press de piernas',3,'10-12'],['Curl femoral tumbado',3,'10-12'],['Extensión de pierna',2,'12-15'],['Gemelo sentado',3,'12-15']]},
B:{n:'Empuje',ex:[['Press banca en Smith',4,'6-8'],['Press inclinado con mancuernas',3,'8-10'],['Aperturas en máquina',3,'12-15'],['Press de hombros con mancuernas',3,'8-10'],['Elevación lateral en máquina',4,'12-15'],['Extensión de tríceps en polea',3,'10-12']]},
C:{n:'Brazos + hombro + core',ex:[['Curl predicador en máquina',3,'8-10'],['Press francés o fondos',3,'8-10'],['Curl martillo',3,'10-12'],['Extensión de tríceps a un brazo en polea',3,'12'],['Curl inclinado con mancuernas',2,'12'],['Elevación lateral a un brazo en polea',3,'15'],['Face pull',3,'15'],['Rotación landmine',3,'10'],['Plancha',3,'45 s']]},
D:{n:'Torso',ex:[['Press inclinado en Smith',4,'6-8'],['Jalón al pecho',3,'8-10'],['Press banca con mancuernas o fondos',3,'8-10'],['Remo sentado agarre en V',3,'10'],['Press militar en máquina',3,'10'],['Elevación lateral',3,'15'],['Curl con barra',2,'10']]},
E:{n:'Hyrox estaciones',ex:[['Peso muerto',3,'5'],['Zancadas con saco',3,'20 m'],['Wall balls',3,'15'],['Remo o SkiErg',3,'500 m'],['Trineo empuje + arrastre',4,'15 m'],['Farmer carry',3,'40 m'],['Burpees con salto',3,'8']]}};
