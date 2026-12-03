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

export const DEFAULT_CONFIG = { gym: true, days: 6, split: 'tl', prio: ['pecho', 'hombro', 'brazos', 'pierna'], run: true, hyrox: true, swim: true, bike: false, runDays: 3, bikeDays: 3, swimDays: 1, hyroxDays: 1, other: false, otherSport: 'padel', otherDays: 2 };

/* Días a la semana que se pueden elegir de cada deporte */
export const DAY_RANGE = { gym: [2, 6], run: [1, 6], bike: [1, 6], swim: [1, 6], hyrox: [1, 6], other: [1, 6] };
export const DAY_KEY = { gym: 'days', run: 'runDays', bike: 'bikeDays', swim: 'swimDays', hyrox: 'hyroxDays', other: 'otherDays' };
const clampDays = (sport, v) => Math.max(DAY_RANGE[sport][0], Math.min(DAY_RANGE[sport][1], Math.round(Number(v) || DEFAULT_CONFIG[DAY_KEY[sport]])));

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
  if (days === 2) return split === 'tl' ? ['T', 'P'] : ['F', 'F'];
  return s.slice(0, days);
}

const POSITIONS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };

/* Genera el plan completo: rutinas + plantilla semanal.
   Vale para cualquier combinación: solo gimnasio, solo correr, solo bici,
   gimnasio + carrera, triatlón casero… */
export function generatePlan(config) {
  const c = { ...DEFAULT_CONFIG, ...config };
  const gym = c.gym !== false;
  c.days = clampDays('gym', c.days);
  c.runDays = clampDays('run', c.runDays);
  c.bikeDays = clampDays('bike', c.bikeDays);
  c.swimDays = clampDays('swim', c.swimDays);
  c.hyroxDays = clampDays('hyrox', c.hyroxDays);
  c.otherDays = clampDays('other', c.otherDays);
  let days = gym ? c.days : 0;
  // Sesiones de estaciones HYROX: son días propios; si con el gimnasio pasan de 6, sustituyen a los últimos de gimnasio
  let hx = c.hyrox ? c.hyroxDays : 0;
  let replaced = 0;
  if (gym && hx && days + hx > 6) {
    // Primero se usan los días libres (dejando el domingo de descanso si se puede); si no caben, sustituyen gimnasio (mínimo 2 de gimnasio)
    const overflow = Math.max(0, days + hx - 7);
    replaced = Math.min(hx, Math.max(days + hx - 6, overflow), days - 2 > 0 ? days - 2 : 0);
    hx -= replaced;
  }
  let seq = gym ? sequence(c.split, days) : [];
  if (replaced) seq = [...seq.slice(0, seq.length - replaced), ...Array(replaced).fill('HX')];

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
  const busy = (d) => template[d].run || template[d].bike || template[d].swim || template[d].other;
  const ALL = [0, 1, 2, 3, 4, 5, 6];
  // Pone una sesión en el primer día libre de la lista (evitando pierna si se puede).
  // Si ya no quedan días libres, la pone en un día que tenga otro deporte (doble sesión), nunca dos del mismo.
  const place = (key, value, prefs, { avoidLeg = true, ok = () => true } = {}) => {
    const list = [...prefs, ...ALL.filter((x) => !prefs.includes(x))];
    const free = (x) => !template[x][key];
    const d =
      list.find((x) => !busy(x) && ok(x) && !(avoidLeg && isLeg(x))) ??
      list.find((x) => !busy(x) && ok(x)) ??
      list.find((x) => !busy(x)) ??
      list.find((x) => free(x) && !template[x].gym && !(avoidLeg && isLeg(x))) ??
      list.find((x) => free(x) && !(avoidLeg && isLeg(x))) ??
      list.find(free);
    if (d != null) template[d][key] = value;
    return d;
  };

  // Estaciones HYROX que no sustituyen al gimnasio: en días sin gimnasio (el sábado primero)
  if (hx) {
    routines.HX = { ...ROUTINES.HX };
    [5, 3, 1, 6, 2, 4, 0]
      .filter((d) => !template[d].gym)
      .slice(0, hx)
      .forEach((d) => {
        template[d].gym = 'HX';
      });
  }

  // Carrera: 1 = tirada larga; 2 = una entre semana + larga; 3 = dos + larga; 4 = tres + larga
  if (c.run || c.hyrox) {
    const n = c.run ? c.runDays : 3;
    const spaced = (list) => (d) => list.every((x) => x == null || Math.abs(d - x) >= 2);
    // La larga primero (sábado), luego las de entre semana: a suave, b series, c/d/e más rodajes suaves
    place('run', 'sat', [5, 6], { avoidLeg: false });
    const a = n >= 2 ? place('run', 'a', [1, 0, 2, 3]) : null;
    const b = n >= 3 ? place('run', 'b', [3, 4, 2, 1, 0], { ok: spaced([a]) }) : null;
    if (n >= 4) place('run', 'c', [4, 2, 0, 3, 1], { ok: spaced([a, b]) });
    ['d', 'e'].slice(0, Math.max(0, n - 4)).forEach((slot) => place('run', slot, [2, 0, 6, 4, 1, 3], { avoidLeg: false }));
  }
  // Bici: 1 = salida larga; 2 = rodaje + larga; 3 = rodaje, intervalos y larga
  if (c.bike) {
    const n = c.bikeDays;
    place('bike', 'long', [6, 5], { avoidLeg: false });
    if (n >= 2) place('bike', 'a', [2, 0, 1, 3, 4]);
    if (n >= 3) place('bike', 'b', [4, 3, 1, 0, 2]);
    // 4-6 días: más rodajes suaves
    ['c', 'd', 'e'].slice(0, Math.max(0, n - 3)).forEach((slot) => place('bike', slot, [0, 3, 1, 5, 2, 4], { avoidLeg: false }));
  }
  // Natación: sesiones numeradas (1 técnica, 2 series, 3 continuo) en días sin carrera ni bici, mejor sin pierna
  if (c.swim) {
    const prefs = [2, 4, 0, 3, 1, 6, 5];
    // 1 técnica, 2 series, 3 continuo; a partir de 4 se repite el ciclo
    for (let k = 1; k <= c.swimDays; k += 1) place('swim', k, prefs);
  }

  // Otro deporte (pádel, fútbol…): días libres, mejor el fin de semana y entre semana por la tarde
  if (c.other) {
    for (let k = 1; k <= c.otherDays; k += 1) place('other', c.otherSport || 'otro', [6, 3, 1, 5, 0, 2, 4], { avoidLeg: false });
  }
  return { config: c, routines, template, created: new Date().toISOString() };
}
