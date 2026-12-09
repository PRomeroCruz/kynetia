/* =========================================================
   Asistente de entrenamiento: crea una rutina semanal completa
   según tu objetivo, tu nivel, los días y minutos que tienes,
   el material, tus lesiones y tu deporte. Funciona con reglas de
   entrenamiento (sin conexión a ninguna IA) y solo usa ejercicios
   de la biblioteca, para que tengan su técnica y su animación.
   ========================================================= */

// [nombre, patrón, material en el que se puede hacer, zonas que cargan]
// material: gym (gimnasio), db (mancuernas), kb (kettlebell), bw (peso corporal), band (gomas)
// zonas: rodilla, hombro, espalda, muneca, tobillo
const POOL = [
  ['Sentadilla con barra', 'squat', ['gym'], ['rodilla', 'espalda']],
  ['Sentadilla goblet', 'squat', ['gym', 'db', 'kb'], ['rodilla']],
  ['Press de piernas', 'squat', ['gym'], ['rodilla']],
  ['Sentadilla hack', 'squat', ['gym'], ['rodilla']],
  ['Peso muerto rumano', 'hinge', ['gym', 'db'], ['espalda']],
  ['Hip thrust', 'hinge', ['gym'], []],
  ['Puente de glúteo', 'hinge', ['bw', 'band', 'db', 'kb'], []],
  ['Kettlebell swing', 'hinge', ['kb'], ['espalda']],
  ['Peso muerto', 'hinge', ['gym'], ['espalda']],
  ['Curl femoral tumbado', 'hinge', ['gym'], []],
  ['Zancadas con mancuernas', 'lunge', ['gym', 'db'], ['rodilla']],
  ['Zancada búlgara', 'lunge', ['gym', 'db', 'bw'], ['rodilla']],
  ['Step-up al banco', 'lunge', ['gym', 'db', 'bw'], ['rodilla']],
  ['Press banca con barra', 'pushH', ['gym'], ['hombro', 'muneca']],
  ['Press banca con mancuernas o fondos', 'pushH', ['gym', 'db'], ['hombro']],
  ['Press inclinado con mancuernas', 'pushH', ['gym', 'db'], ['hombro']],
  ['Flexiones', 'pushH', ['bw', 'band', 'db', 'kb'], ['muneca', 'hombro']],
  ['Press militar con barra', 'pushV', ['gym'], ['hombro', 'espalda']],
  ['Press de hombros con mancuernas', 'pushV', ['gym', 'db'], ['hombro']],
  ['Press Arnold', 'pushV', ['gym', 'db'], ['hombro']],
  ['Dominadas', 'pullV', ['gym', 'bw'], ['hombro']],
  ['Jalón al pecho', 'pullV', ['gym'], ['hombro']],
  ['Jalón agarre estrecho', 'pullV', ['gym'], []],
  ['Remo con mancuerna a una mano', 'pullH', ['gym', 'db', 'kb'], []],
  ['Remo sentado agarre en V', 'pullH', ['gym'], []],
  ['Remo con barra', 'pullH', ['gym'], ['espalda']],
  ['Face pull', 'pullH', ['gym', 'band'], []],
  ['Elevación lateral', 'arms', ['gym', 'db', 'band'], ['hombro']],
  ['Curl con mancuernas', 'arms', ['gym', 'db'], []],
  ['Curl martillo', 'arms', ['gym', 'db', 'kb'], []],
  ['Extensión de tríceps con cuerda', 'arms', ['gym', 'band'], []],
  ['Extensión de tríceps sobre la cabeza', 'arms', ['gym', 'db'], ['hombro']],
  ['Gemelo de pie', 'calf', ['gym', 'bw', 'db'], ['tobillo']],
  ['Plancha', 'core', ['gym', 'db', 'kb', 'bw', 'band'], []],
  ['Plancha lateral', 'core', ['gym', 'db', 'kb', 'bw', 'band'], []],
  ['Pallof press', 'core', ['gym', 'band'], []],
  ['Rueda abdominal', 'core', ['gym', 'bw'], ['espalda']],
  ['Rotación landmine', 'core', ['gym'], ['espalda']],
  ['Farmer carry', 'carry', ['gym', 'db', 'kb'], []],
  ['Sentadilla en multipower', 'squat', ['gym'], ['rodilla']],
  ['Sentadilla sumo con mancuerna', 'squat', ['db', 'kb', 'gym'], ['rodilla']],
  ['Peso muerto con mancuernas', 'hinge', ['db', 'gym'], ['espalda']],
  ['Hip thrust a una pierna', 'hinge', ['bw', 'band', 'db'], []],
  ['Patada de glúteo en polea', 'hinge', ['gym'], []],
  ['Press de pecho en máquina', 'pushH', ['gym'], ['hombro']],
  ['Fondos en paralelas', 'pushH', ['gym', 'bw'], ['hombro', 'muneca']],
  ['Push press', 'pushV', ['gym'], ['hombro', 'espalda']],
  ['Dominadas asistidas', 'pullV', ['gym'], ['hombro']],
  ['Remo invertido', 'pullH', ['bw', 'gym'], []],
  ['Remo en T', 'pullH', ['gym'], ['espalda']],
  ['Pull-over con mancuerna', 'pullV', ['db', 'gym'], ['hombro']],
  ['Elevación lateral en polea', 'arms', ['gym'], ['hombro']],
  ['Curl araña', 'arms', ['gym', 'db'], []],
  ['Gemelo sentado', 'calf', ['gym'], ['tobillo']],
  ['Dead bug', 'core', ['gym', 'db', 'kb', 'bw', 'band'], []],
  ['Bird dog', 'core', ['gym', 'db', 'kb', 'bw', 'band'], []],
  ['Russian twist', 'core', ['gym', 'db', 'kb', 'bw', 'band'], ['espalda']],
  ['Crunch en polea', 'core', ['gym'], []],
  ['Salto al cajón', 'plyo', ['gym', 'bw'], ['rodilla', 'tobillo']],
  ['Salto horizontal', 'plyo', ['bw', 'gym', 'db', 'kb', 'band'], ['rodilla', 'tobillo']],
  ['Saltos a una pierna (hops)', 'plyo', ['bw', 'gym', 'db', 'kb', 'band'], ['rodilla', 'tobillo']],
  ['Cargada de potencia', 'plyo', ['gym'], ['espalda', 'muneca']],
  ['Skipping (rodillas arriba)', 'agility', ['gym', 'db', 'kb', 'bw', 'band'], ['tobillo']],
  ['Kettlebell swing', 'plyo', ['kb', 'gym'], ['espalda']],
  ['Thruster', 'cond', ['gym', 'db'], ['rodilla', 'hombro']],
  ['Sentadilla con salto', 'plyo', ['bw', 'gym', 'db', 'kb', 'band'], ['rodilla', 'tobillo']],
  ['Zancadas con salto', 'plyo', ['bw', 'gym', 'db', 'kb', 'band'], ['rodilla']],
  ['Lanzamiento de balón medicinal', 'plyo', ['gym'], ['hombro']],
  ['Escalera de agilidad', 'agility', ['gym', 'db', 'kb', 'bw', 'band'], ['tobillo']],
  ['Saltos laterales', 'agility', ['gym', 'db', 'kb', 'bw', 'band'], ['rodilla', 'tobillo']],
  ['Sprints con cambio de dirección', 'agility', ['gym', 'db', 'kb', 'bw', 'band'], ['rodilla', 'tobillo']],
  ['Burpees con salto', 'cond', ['bw', 'gym', 'db', 'kb', 'band'], ['muneca', 'rodilla']],
  ['Remo ergómetro', 'cond', ['gym'], ['espalda']],
  ['Bici de aire (assault)', 'cond', ['gym'], []],
  ['Saltos a la comba', 'cond', ['gym', 'db', 'kb', 'bw', 'band'], ['tobillo']],
  ['Mountain climbers', 'cond', ['gym', 'db', 'kb', 'bw', 'band'], ['muneca']],
  ['Wall balls', 'cond', ['gym'], ['rodilla', 'hombro']]
];

export const GOALS_T = {
  fuerza: { n: 'Fuerza', d: 'Mover más peso: pocas repeticiones, cargas altas y descansos largos.', main: [4, '4-6', 180], acc: [3, '8-10', 90] },
  hipertrofia: { n: 'Ganar músculo', d: 'Repeticiones medias cerca del fallo y volumen suficiente por músculo.', main: [4, '8-10', 120], acc: [3, '10-15', 75] },
  explosividad: { n: 'Explosividad', d: 'Saltos y lanzamientos primero, fuerza después: más potencia y velocidad.', main: [4, '4-6', 150], acc: [3, '6-8', 90], pre: ['plyo', 'plyo'] },
  agilidad: { n: 'Agilidad', d: 'Cambios de dirección, pies rápidos y fuerza en una pierna.', main: [3, '6-8', 120], acc: [3, '8-10', 75], pre: ['agility', 'agility', 'plyo'] },
  resistencia: { n: 'Resistencia', d: 'Circuitos con poco descanso y bloques de cardio intenso.', main: [3, '12-15', 45], acc: [3, '15-20', 30], post: ['cond', 'cond'] },
  grasa: { n: 'Perder grasa', d: 'Fuerza para mantener el músculo y un final de cardio intenso.', main: [3, '8-12', 75], acc: [3, '12-15', 60], post: ['cond'] },
  salud: { n: 'Salud y forma', d: 'Todo el cuerpo, técnica cuidada y esfuerzo moderado.', main: [3, '8-12', 90], acc: [2, '12-15', 60] }
};
export const LEVELS = { principiante: 'Principiante', intermedio: 'Intermedio', avanzado: 'Avanzado' };
export const EQUIP = { gym: 'Gimnasio completo', db: 'Mancuernas', kb: 'Kettlebell', bw: 'Peso corporal (en casa)', band: 'Gomas elásticas', bar: 'Barra y discos', bench: 'Banco', pullbar: 'Barra de dominadas', trx: 'TRX o anillas', box: 'Cajón o escalón', ball: 'Balón medicinal' };
export const INJURIES = { rodilla: 'Rodilla', hombro: 'Hombro', espalda: 'Espalda baja', muneca: 'Muñeca', tobillo: 'Tobillo', cadera: 'Cadera', codo: 'Codo', cuello: 'Cuello' };

// Material de casa que sirve para ejercicios concretos (además de lo que indica el POOL)
const EXTRA_EQUIP = {
  bar: ['Sentadilla con barra', 'Peso muerto', 'Peso muerto rumano', 'Remo con barra', 'Press militar con barra', 'Hip thrust', 'Push press', 'Thruster', 'Cargada de potencia'],
  bench: ['Press banca con mancuernas o fondos', 'Press inclinado con mancuernas', 'Step-up al banco', 'Zancada búlgara', 'Hip thrust', 'Remo con mancuerna a una mano', 'Pull-over con mancuerna'],
  pullbar: ['Dominadas', 'Remo invertido'],
  trx: ['Remo invertido', 'Fondos en paralelas', 'Flexiones'],
  box: ['Salto al cajón', 'Step-up al banco', 'Zancada búlgara'],
  ball: ['Lanzamiento de balón medicinal', 'Wall balls', 'Russian twist']
};
// Zonas que cargan, para las lesiones añadidas
const EXTRA_ZONES = {
  cadera: ['Sentadilla con barra', 'Peso muerto', 'Peso muerto sumo', 'Sentadilla sumo con mancuerna', 'Zancadas con mancuernas', 'Zancada búlgara', 'Zancadas con salto', 'Kettlebell swing', 'Sprints con cambio de dirección', 'Saltos laterales'],
  codo: ['Extensión de tríceps sobre la cabeza', 'Extensión de tríceps con cuerda', 'Curl con mancuernas', 'Curl martillo', 'Curl araña', 'Fondos en paralelas', 'Flexiones', 'Press banca con barra', 'Dominadas', 'Dominadas asistidas'],
  cuello: ['Sentadilla con barra', 'Press militar con barra', 'Push press', 'Thruster', 'Farmer carry', 'Rueda abdominal']
};

// Lo que escribes a mano («tengo barra de dominadas», «me duele el codo») se traduce a las opciones
const MAT_WORDS = [[/dominad/, 'pullbar'], [/trx|anilla/, 'trx'], [/caj[oó]n|escal[oó]n|step/, 'box'], [/bal[oó]n|medicinal|wall ?ball/, 'ball'], [/banco/, 'bench'], [/barra|disco/, 'bar'], [/mancuern/, 'db'], [/kettle|pesa rusa/, 'kb'], [/goma|banda|el[aá]stic/, 'band'], [/polea|m[aá]quina|gimnasio/, 'gym']];
const INJ_WORDS = [[/rodill|menisco|ligamento|rotul/, 'rodilla'], [/hombr|manguito|clav[ií]cula/, 'hombro'], [/espalda|lumbar|hernia|ci[aá]tic/, 'espalda'], [/mu[nñ]ec/, 'muneca'], [/tobill|aquiles|esguince/, 'tobillo'], [/cadera|ingle|pubalgia|psoas/, 'cadera'], [/codo|epicondil|tendinitis de codo/, 'codo'], [/cuello|cervical/, 'cuello']];
const words = (text, table) => {
  const t = String(text || '').toLowerCase();
  const found = [];
  t.split(/[,;\n]|\by\b/).forEach((part) => {
    const hit = table.find(([re]) => re.test(part));
    if (hit && !found.includes(hit[1])) found.push(hit[1]);
  });
  return found;
};

/* Peticiones libres («más pierna», «sin saltos», «abdomen»): qué añadir o quitar a cada día */
const REQ_WORDS = [
  [/pierna|cuadricep|cuádricep|muslo/, 'add', 'squat', 'pierna'],
  [/gl[uú]teo|culo|femoral|isquio/, 'add', 'hinge', 'glúteo y femoral'],
  [/pecho|pectoral/, 'add', 'pushH', 'pecho'],
  [/espalda|dorsal/, 'add', 'pullV', 'espalda'],
  [/hombro|deltoide/, 'add', 'pushV', 'hombro'],
  [/brazo|b[ií]ceps|tr[ií]ceps/, 'add', 'arms', 'brazos'],
  [/abdom|abs\b|core|tableta/, 'add', 'core', 'abdomen'],
  [/gemelo|pantorrilla/, 'add', 'calf', 'gemelos'],
  [/sin saltos|no (puedo )?saltar|nada de saltos|sin impacto/, 'avoid', 'plyo', 'sin saltos'],
  [/sin cardio|nada de cardio|no (quiero )?cardio/, 'avoid', 'cond', 'sin cardio']
];
export function parseRequest(text) {
  const t = String(text || '').toLowerCase();
  const out = { add: [], avoid: [], said: [] };
  if (!t.trim()) return out;
  // «sin X»: quitar, nunca añadir
  REQ_WORDS.forEach(([re, kind, pat, label]) => {
    if (!re.test(t)) return;
    if (kind === 'add' && new RegExp(`(sin|nada de|no)\\s+(\\w+\\s+)?(${re.source})`).test(t)) return;
    if (!out[kind].includes(pat)) {
      out[kind].push(pat);
      out.said.push(label);
    }
  });
  return out;
}

/* Material y lesiones finales: lo marcado más lo que hayas escrito */
export function withExtras(o) {
  const material = [...new Set([...(o.material || []), ...words(o.otroMaterial, MAT_WORDS)])];
  const lesiones = [...new Set([...(o.lesiones || []), ...words(o.otraLesion, INJ_WORDS)])];
  return { ...o, material, lesiones };
}
export const FOR_SPORT = {
  gym: { n: 'Solo gimnasio', d: 'Fuerza y músculo', extra: [] },
  run: { n: 'Correr', d: 'Rutinas + sesiones de carrera', extra: ['lunge', 'calf', 'core'], tip: 'Para correr: trabajo a una pierna, gemelo y core para una zancada estable y menos lesiones.' },
  bike: { n: 'Ciclismo', d: 'Rutinas + salidas en bici', extra: ['squat', 'hinge', 'core'], tip: 'Para la bici: cuádriceps y glúteo fuertes y espalda resistente para aguantar la postura.' },
  swim: { n: 'Natación', d: 'Rutinas + sesiones de piscina', extra: ['pullV', 'pullH', 'core'], tip: 'Para nadar: espalda, hombro sano (face pull) y core para una brazada potente.' },
  hyrox: { n: 'HYROX', d: 'Rutinas + carrera y estaciones', extra: ['carry', 'cond', 'lunge'], tip: 'Para HYROX: piernas resistentes, agarre (farmer carry) y trabajo cansado.' },
  raqueta: { n: 'Pádel o tenis', d: 'Rutinas para raqueta', extra: ['agility', 'core', 'pullH'], tip: 'Para raqueta: pies rápidos, rotación de tronco y hombro estable.' },
  equipo: { n: 'Fútbol o deportes de equipo', d: 'Rutinas para deportes de equipo', extra: ['agility', 'plyo', 'lunge'], tip: 'Para deportes de equipo: sprints, cambios de dirección y fuerza en una pierna.' },
  combate: { n: 'Combate', d: 'Rutinas para combate', extra: ['plyo', 'core', 'cond'], tip: 'Para combate: potencia, core fuerte y aguantar el ritmo de los asaltos.' }
};

const DAY_TYPES = {
  full: { n: 'Cuerpo completo', pats: ['squat', 'pushH', 'pullV', 'hinge', 'pushV', 'pullH', 'core', 'lunge', 'arms'] },
  upper: { n: 'Torso', pats: ['pushH', 'pullV', 'pushV', 'pullH', 'arms', 'arms', 'core', 'pushH'] },
  lower: { n: 'Pierna', pats: ['squat', 'hinge', 'lunge', 'core', 'calf', 'hinge', 'carry'] },
  push: { n: 'Empuje (pecho, hombro, tríceps)', pats: ['pushH', 'pushV', 'pushH', 'arms', 'core', 'arms'] },
  pull: { n: 'Tirón (espalda y bíceps)', pats: ['pullV', 'pullH', 'pullH', 'arms', 'core', 'carry'] },
  legs: { n: 'Pierna completa', pats: ['squat', 'hinge', 'lunge', 'calf', 'core', 'hinge'] },
  circuit: { n: 'Circuito', pats: ['squat', 'pushH', 'pullH', 'lunge', 'core', 'hinge', 'pullV'] }
};
const SPLITS = {
  2: ['full', 'full'],
  3: ['full', 'full', 'full'],
  4: ['upper', 'lower', 'upper', 'lower'],
  5: ['upper', 'lower', 'push', 'pull', 'legs'],
  6: ['push', 'pull', 'legs', 'push', 'pull', 'legs']
};

/* Ejercicios por patrón que encajan con tu material y tus lesiones */
function options(pat, o) {
  const equip = o.material?.length ? o.material : ['gym'];
  const avoid = o.lesiones || [];
  const canDo = (n, eq) => eq.some((e) => equip.includes(e)) || equip.some((e) => EXTRA_EQUIP[e]?.includes(n));
  const hurts = (n, zones) => zones.some((z) => avoid.includes(z)) || avoid.some((z) => EXTRA_ZONES[z]?.includes(n));
  return POOL.filter(([n, p, eq, zones]) => p === pat && canDo(n, eq) && !hurts(n, zones));
}

/**
 * Crea la rutina.
 * @param {{objetivo, nivel, dias, minutos, material: string[], lesiones: string[], deporte}} o
 * @returns {{ title, days: {name, items: {n, sets, reps, rest, note}[], min}[], tips: string[] }}
 */
export function generateTraining(input) {
  const o = withExtras(input);
  const goal = GOALS_T[o.objetivo] || GOALS_T.hipertrofia;
  const dias = Math.max(2, Math.min(6, Number(o.dias) || 3));
  const minutos = Math.max(20, Math.min(120, Number(o.minutos) || 60));
  const lvl = o.nivel || 'intermedio';
  const sport = FOR_SPORT[o.deporte] || FOR_SPORT.gym;
  const circuit = o.objetivo === 'resistencia';
  const types = circuit ? Array(dias).fill('circuit') : SPLITS[dias];
  const adjSets = (s) => Math.max(2, s + (lvl === 'principiante' ? -1 : lvl === 'avanzado' ? 1 : 0));
  const req = parseRequest(input.peticion);

  const days = types.map((type0, di) => {
    // Si una lesión o el material dejan el día sin su ejercicio principal (p. ej. empuje con hombro lesionado), pasa a cuerpo completo
    const type = options(DAY_TYPES[type0].pats[0], o).length ? type0 : 'full';
    const dt = DAY_TYPES[type];
    // Orden: lo específico del objetivo (saltos, agilidad) primero, luego fuerza, luego lo del deporte y el cardio al final
    // Lo que pides se mete antes del cardio final (para que quepa en tu tiempo); lo que no quieres, fuera
    const pats = [...(goal.pre || []), ...dt.pats, ...req.add, ...sport.extra.filter((p, i) => i === di % sport.extra.length), ...(goal.post || [])].filter((p) => !req.avoid.includes(p));
    const used = new Set();
    const items = [];
    let time = 8; // calentamiento
    pats.forEach((pat, i) => {
      const opts = options(pat, o).filter(([n]) => !used.has(n));
      if (!opts.length) return;
      // Para variar entre días, cada día elige otra opción del mismo patrón
      const [n] = opts[(di + i) % opts.length];
      const isMain = i < (goal.pre?.length || 0) + 2 && !['plyo', 'agility', 'cond', 'core', 'calf', 'carry', 'arms'].includes(pat);
      const special = pat === 'plyo' ? [3, '5', 120] : pat === 'agility' ? [4, '20 s', 60] : pat === 'cond' ? [circuit ? 4 : 3, circuit ? '1 min' : '45 s', 60] : pat === 'core' ? [3, '30-45 s', 45] : pat === 'carry' ? [3, '30 m', 75] : circuit && pat === 'pullV' ? [3, '6-10', 30] : null;
      const [sets, reps, rest] = special || (isMain ? goal.main : goal.acc);
      const s = special ? sets : adjSets(sets);
      const cost = (s * (Math.min(rest, 240) + 45)) / 60;
      if (time + cost > minutos && items.length >= 3 && !req.add.includes(pat)) return;
      used.add(n);
      time += cost;
      items.push({ n, sets: s, reps, rest: circuit && !special ? 30 : rest, note: pat === 'plyo' ? 'máxima potencia, para si pierdes altura' : pat === 'agility' ? 'pies rápidos, descansa andando' : isMain && lvl === 'principiante' ? 'aprende la técnica con poco peso' : '' });
    });
    return { name: `Día ${di + 1} · ${dt.n}`, items, min: Math.round(time) };
  });

  const tips = [
    goal.d,
    lvl === 'principiante' ? 'Empieza con pesos con los que te sobren 3 repeticiones. Sube cuando la técnica sea perfecta.' : 'Deja 1-2 repeticiones en recámara. Cuando llegues al tope del rango en todas las series, sube el peso.',
    circuit ? 'Hazlo en circuito: un ejercicio detrás de otro con poco descanso; descansa 2 minutos al acabar cada vuelta.' : 'Calienta 5-8 minutos y haz 1-2 series suaves del primer ejercicio.',
    sport.tip,
    (o.lesiones || []).length ? `Hemos quitado los ejercicios que más cargan: ${(o.lesiones || []).map((l) => INJURIES[l]?.toLowerCase()).join(', ')}. Si algo molesta, para y consulta a un fisioterapeuta.` : null,
    req.said.length ? `Lo que pediste: ${req.said.join(', ')}. ${req.add.length ? 'Cada día lleva un ejercicio más para eso.' : ''}`.trim() : null,
    String(input.peticion || '').trim() && !req.said.length ? `Hemos leído «${String(input.peticion).trim().slice(0, 80)}», pero no sabemos ajustarlo solo: revisa la rutina y cambia lo que quieras al guardarla.` : null,
    String(input.otraLesion || '').trim() && !words(input.otraLesion, INJ_WORDS).length ? `Sobre «${String(input.otraLesion).trim().slice(0, 60)}»: no sabemos qué ejercicios cargan esa zona, así que revisa la rutina y cambia lo que te moleste.` : null
  ].filter(Boolean);

  return { title: `${goal.n} · ${dias} días`, days, tips };
}

/* Para guardar como rutinas propias: [nombre, series, reps, descanso] */
export const toRoutine = (title, day) => ({ n: `${title.split(' · ')[0]} · ${day.name}`, ex: day.items.map((x) => [x.n, x.sets, x.reps, x.rest]) });
