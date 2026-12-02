import { ROUTINES } from '../data/plan.js';

/* =========================================================
   Generador de plan: a partir de unas preguntas crea las
   rutinas y reparte gimnasio, carrera y natación en la semana.
   ========================================================= */
export const SPLITS = {
  tl: { label: 'Torso / Pierna', hint: 'Cada grupo 2 veces por semana. Encaja bien con correr.' },
  ppl: { label: 'Empuje / Tirón / Pierna', hint: 'Clásico para ganar tamaño.' },
  bro: { label: 'Por grupo muscular', hint: 'Un día pecho, otro hombro, otro brazos…' },
  full: { label: 'Cuerpo completo', hint: 'Todo el cuerpo en cada sesión. Ideal con 3-4 días.' }
};

export const PRIORITIES = {
  pecho: 'Pecho',
  hombro: 'Hombros',
  brazos: 'Brazos',
  pierna: 'Piernas y glúteo',
  espalda: 'Espalda'
};

export const DEFAULT_CONFIG = { gym: true, days: 6, split: 'tl', prio: ['pecho', 'hombro', 'brazos', 'pierna'], run: true, hyrox: true, swim: true, bike: false };

/* Ejercicios por grupo (todos están en la biblioteca, con su técnica) */
const POOL = {
  pecho: [['Press banca en Smith', '6-8'], ['Press inclinado con mancuernas', '8-10'], ['Aperturas en máquina', '12-15'], ['Press inclinado en Smith', '6-8'], ['Press banca con mancuernas o fondos', '8-10']],
  hombroPress: [['Press de hombros con mancuernas', '8-10'], ['Press militar en máquina', '8-10']],
  lateral: [['Elevación lateral en máquina', '12-15'], ['Elevación lateral a un brazo en polea', '12-15'], ['Elevación lateral', '15']],
  posterior: [['Face pull', '15']],
  biceps: [['Curl predicador en máquina', '8-10'], ['Curl martillo', '10-12'], ['Curl inclinado con mancuernas', '12'], ['Curl con barra', '10']],
  triceps: [['Extensión de tríceps en polea', '10-12'], ['Press francés o fondos', '8-10'], ['Extensión de tríceps a un brazo en polea', '12']],
  cuad: [['Sentadilla hack', '6-8'], ['Press de piernas', '10-12'], ['Zancada búlgara', '8-10'], ['Extensión de pierna', '12-15']],
  femoral: [['Peso muerto rumano', '8'], ['Curl femoral tumbado', '10-12']],
  gemelo: [['Gemelo sentado', '12-15']],
  espalda: [['Jalón al pecho', '8-10'], ['Remo sentado agarre en V', '10']],
  core: [['Plancha', '45 s'], ['Rotación landmine', '10']]
};

const pick = (group, i) => POOL[group][i % POOL[group].length];

/* Monta una sesión a partir de [grupo, series, nº de ejercicios, músculo].
   Si el músculo es prioritario, su primer ejercicio lleva una serie más. */
function build(parts, variant, prio) {
  const seen = new Set();
  const ex = [];
  parts.forEach(([group, sets, count = 1, muscle]) => {
    const boost = muscle && prio.includes(muscle);
    for (let k = 0; k < count; k += 1) {
      let tries = 0;
      let [n, reps] = pick(group, variant + k);
      while (seen.has(n) && tries < POOL[group].length) {
        tries += 1;
        [n, reps] = pick(group, variant + k + tries);
      }
      if (seen.has(n)) continue;
      seen.add(n);
      ex.push([n, sets + (boost && k === 0 ? 1 : 0), reps]);
    }
  });
  return ex;
}

const BACK = (prio) => (prio.includes('espalda') ? 2 : 1);

/* Tipos de sesión (unas 18-22 series cada una) */
const TORSO = [
  ['Torso · pecho y hombro', [['pecho', 4, 1, 'pecho'], ['pecho', 3, 1], ['hombroPress', 3, 1, 'hombro'], ['lateral', 4, 1, 'hombro'], ['triceps', 3, 1, 'brazos'], ['posterior', 2]]],
  ['Torso · brazos y hombro', [['hombroPress', 3, 1, 'hombro'], ['lateral', 3, 1, 'hombro'], ['biceps', 3, 2, 'brazos'], ['triceps', 3, 2, 'brazos'], ['espalda', 2, BACK]]],
  ['Torso · pecho y brazos', [['pecho', 4, 1, 'pecho'], ['pecho', 3, 1], ['lateral', 4, 1, 'hombro'], ['biceps', 3, 1, 'brazos'], ['triceps', 3, 1, 'brazos'], ['espalda', 2, BACK]]]
];
const LEG = [
  ['Pierna · cuádriceps', [['cuad', 4, 1, 'pierna'], ['cuad', 3, 2], ['femoral', 3, 1], ['gemelo', 3], ['core', 3]]],
  ['Pierna · glúteo y femoral', [['femoral', 4, 1, 'pierna'], ['femoral', 3, 1], ['cuad', 3, 2], ['gemelo', 3], ['core', 3]]]
];
const resolve = (parts, p) => parts.map(([g, s, c, m]) => [g, s, typeof c === 'function' ? c(p) : c, m]);
const fixed = ([n, parts]) => (v, p) => ({ n, ex: build(resolve(parts, p), v, p) });

const SESSIONS = {
  T: (v, p) => fixed(TORSO[v % 3])(v, p),
  P: (v, p) => fixed(LEG[v % 2])(v, p),
  PUSH: fixed(['Empuje · pecho, hombro y tríceps', [['pecho', 4, 1, 'pecho'], ['pecho', 3, 2], ['hombroPress', 3, 1, 'hombro'], ['lateral', 4, 1, 'hombro'], ['triceps', 3, 1, 'brazos']]]),
  PULL: fixed(['Tirón · brazos y hombro posterior', [['espalda', 3, BACK, 'espalda'], ['posterior', 3], ['biceps', 3, 3, 'brazos'], ['lateral', 3, 1, 'hombro'], ['core', 3]]]),
  CHEST: fixed(['Pecho y tríceps', [['pecho', 4, 1, 'pecho'], ['pecho', 3, 3], ['triceps', 3, 1, 'brazos']]]),
  SHOULDER: fixed(['Hombro', [['hombroPress', 4, 1, 'hombro'], ['hombroPress', 3, 1], ['lateral', 4, 2, 'hombro'], ['posterior', 3], ['espalda', 2, BACK, 'espalda']]]),
  ARMS: fixed(['Brazos', [['biceps', 3, 3, 'brazos'], ['triceps', 3, 3, 'brazos'], ['core', 3]]]),
  F: fixed(['Cuerpo completo', [['cuad', 3, 1, 'pierna'], ['pecho', 3, 1, 'pecho'], ['femoral', 2, 1, 'pierna'], ['hombroPress', 2, 1, 'hombro'], ['lateral', 3, 1, 'hombro'], ['biceps', 2, 1, 'brazos'], ['triceps', 2, 1, 'brazos'], ['espalda', 2, 1, 'espalda']]])
};

const LEGS = new Set(['P']);

/* Orden de sesiones según el tipo de rutina y los días */
function sequence(split, days) {
  const s = {
    tl: ['P', 'T', 'T', 'P', 'T', 'P'],
    ppl: ['P', 'PUSH', 'PULL', 'P', 'PUSH', 'PULL'],
    bro: ['CHEST', 'P', 'SHOULDER', 'ARMS', 'P', 'CHEST'],
    full: ['F', 'F', 'F', 'F', 'F', 'F']
  }[split];
  if (days === 5 && split === 'tl') return ['P', 'T', 'P', 'T', 'T'];
  if (days === 4 && split === 'tl') return ['P', 'T', 'P', 'T'];
  if (days === 3) return split === 'full' ? ['F', 'F', 'F'] : split === 'tl' ? ['T', 'P', 'T'] : s.slice(0, 3);
  return s.slice(0, days);
}

const POSITIONS = { 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };

/* Genera el plan completo: rutinas + plantilla semanal.
   Vale para cualquier combinación: solo gimnasio, solo correr, solo bici,
   gimnasio + carrera, triatlón casero… */
export function generatePlan(config) {
  const c = { ...DEFAULT_CONFIG, ...config };
  const gym = c.gym !== false;
  const days = gym ? Math.max(3, Math.min(6, c.days)) : 0;
  let seq = gym ? sequence(c.split, days) : [];
  // Con Hyrox y 5-6 días, el último día de gimnasio son las estaciones
  if (gym && c.hyrox && days >= 5) seq = [...seq.slice(0, -1), 'HX'];

  const routines = {};
  const counts = {};
  const codes = seq.map((type) => {
    if (type === 'HX') {
      routines.HX = { ...ROUTINES.HX };
      return 'HX';
    }
    counts[type] = (counts[type] || 0) + 1;
    const v = counts[type] - 1;
    const base = SESSIONS[type](v, c.prio);
    const prefix = { T: 'T', P: 'P', PUSH: 'E', PULL: 'TR', CHEST: 'PE', SHOULDER: 'HO', ARMS: 'BR', F: 'CC' }[type];
    const code = `${prefix}${v + 1}`;
    routines[code] = { n: base.n, ex: base.ex };
    return code;
  });

  const template = Array.from({ length: 7 }, () => ({}));
  if (gym)
    POSITIONS[days].forEach((pos, i) => {
      template[pos].gym = codes[i];
    });

  const isLeg = (d) => gym && POSITIONS[days].includes(d) && LEGS.has(seq[POSITIONS[days].indexOf(d)]);
  const busy = (d) => template[d].run || template[d].bike;
  // Pone una sesión en el primer día libre de la lista (evitando pierna si se puede)
  const place = (key, value, prefs, { avoidLeg = true, ok = () => true } = {}) => {
    const d = prefs.find((x) => !busy(x) && ok(x) && !(avoidLeg && isLeg(x))) ?? prefs.find((x) => !busy(x) && ok(x)) ?? prefs.find((x) => !busy(x));
    if (d != null) template[d][key] = value;
    return d;
  };

  // Carrera: dos entre semana (separadas) y la larga o rondas el sábado
  if (c.run || c.hyrox) {
    const a = place('run', 'a', [1, 0, 2, 3]);
    place('run', 'b', [3, 4, 2, 1, 0], { ok: (d) => a == null || Math.abs(d - a) >= 2 });
    place('run', 'sat', [5, 6], { avoidLeg: false });
  }
  // Bici: rodaje, intervalos y salida larga (el domingo si el sábado ya hay carrera)
  if (c.bike) {
    place('bike', 'a', [2, 0, 1, 3, 4]);
    place('bike', 'b', [4, 3, 1, 0, 2]);
    place('bike', 'long', [6, 5], { avoidLeg: false });
  }
  // Natación suave: un día sin carrera ni bici (y mejor sin pierna)
  if (c.swim) {
    const free = [2, 3, 1, 4, 0, 5, 6].find((d) => !busy(d) && !isLeg(d)) ?? [2, 3, 1, 4, 0, 5, 6].find((d) => !busy(d)) ?? 2;
    template[free].swim = true;
  }
  return { config: c, routines, template, created: new Date().toISOString() };
}
