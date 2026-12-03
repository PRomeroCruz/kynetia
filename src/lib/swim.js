import { DELOAD } from '../data/plan.js';

/* =========================================================
   Natación: sesiones concretas por semana del plan y
   ejercicios de técnica. Tres tipos que rotan:
   1 = técnica + aeróbico suave, 2 = series, 3 = nado continuo.
   El volumen sube poco a poco y baja en las semanas de descarga.
   ========================================================= */

/* Ejercicios de técnica (los que salen en las sesiones) */
export const DRILLS = [
  { n: 'Patada con tabla', d: 'Tabla delante, brazos estirados. Patada corta y continua desde la cadera, sin doblar mucho las rodillas.' },
  { n: 'Crol a un brazo', d: 'Un brazo estirado delante y nadas solo con el otro. Respira hacia el lado del brazo que trabaja. Mejora la tracción.' },
  { n: 'Alcance (catch-up)', d: 'Una mano no empieza a tirar hasta que la otra llega delante. Alarga la brazada y te hace deslizar.' },
  { n: 'Puño cerrado', d: 'Nadas con los puños cerrados: aprendes a apoyarte con todo el antebrazo. Después, al abrir la mano, notas más agarre.' },
  { n: 'Toque de cadera y axila', d: 'En el recobro, el pulgar roza la cadera y luego la axila. Mantiene el codo alto y relajado.' },
  { n: 'Pull buoy', d: 'Pull buoy entre los muslos y solo brazos. Ayuda a la posición del cuerpo y fortalece la tracción.' },
  { n: 'Respiración cada 3', d: 'Respiras cada tres brazadas, alternando lados. Equilibra la brazada y ayuda a nadar recto.' },
  { n: 'Remadas (sculling)', d: 'Brazos delante, mueves las manos en forma de ocho para avanzar. Mejora la sensibilidad con el agua.' },
  { n: 'Patada lateral', d: 'De lado, con un brazo estirado y la cara al agua, giras para respirar. Enseña la rotación del cuerpo.' }
];

const r25 = (m) => Math.max(25, Math.round(m / 25) * 25);

/**
 * Sesión de natación detallada.
 * @param {number} w semana del plan (1-20)
 * @param {number} k tipo de sesión: 1 técnica, 2 series, 3 continuo
 * @param {number} [level] metros que sueles nadar por sesión: si nadas más que la sesión base, la parte principal crece
 * @returns {{ title, total, blocks: { name, items: string[] }[] }}
 */
export function swimWorkout(w, k = 1, level = 0) {
  const deload = DELOAD.includes(w);
  const f = deload ? 0.75 : 1;
  // Nivel: cuánto más larga es tu sesión habitual que la base (entre 1 y 3 veces)
  const base = swimWorkoutBase(w, k, f);
  const x = level > base ? Math.min(3, level / base) : 1;
  const grow = Math.min(w, 16); // a partir de la 16 ya no sube
  const warm = { name: 'Calentamiento', items: [`${r25(200 * f)} m crol suave`, `${r25(100 * f)} m de otro estilo (espalda o braza)`] };
  const cool = { name: 'Vuelta a la calma', items: ['100 m muy suave, el estilo que quieras'] };

  if (k === 2) {
    const reps = Math.round((6 + Math.floor(grow / 3)) * f * x);
    const dist = grow >= 9 ? 100 : 50;
    const rest = dist === 100 ? 20 : 15;
    const main = { name: 'Principal', items: [`${reps} × ${dist} m crol a ritmo fuerte pero constante`, `Descansa ${rest}" entre cada uno`, 'Intenta que el último salga igual de rápido que el primero'] };
    const pull = { name: 'Fuerza de brazos', items: [`4 × 50 m Pull buoy (descansa 15")`] };
    const total = r25(200 * f) + r25(100 * f) + reps * dist + 200 + 100;
    return { title: 'Series', total, blocks: [warm, main, pull, cool] };
  }

  if (k === 3) {
    const cont = r25((400 + grow * 50) * f * x);
    const main = { name: 'Principal', items: [`${cont} m crol continuo a ritmo cómodo (como para poder hablar al parar)`, 'Respiración cada 3 si te ves cómodo; si no, cada 2'] };
    const kick = { name: 'Piernas', items: ['4 × 50 m Patada con tabla (descansa 20")'] };
    const total = r25(200 * f) + r25(100 * f) + cont + 200 + 100;
    return { title: 'Nado continuo', total, blocks: [warm, main, kick, cool] };
  }

  // 1 · técnica + aeróbico suave (la sesión de recuperación)
  const drills = [DRILLS[(w + 1) % 4 + 1], DRILLS[(w + 3) % 4 + 1], DRILLS[0]];
  const aer = r25((200 + grow * 25) * f * Math.max(1, x * 1.6 - 0.6));
  const tech = { name: 'Técnica', items: drills.map((d) => `4 × 25 m ${d.n} (descansa 20")`) };
  const main = { name: 'Aeróbico', items: [`${aer} m crol suave, alargando la brazada`] };
  const total = r25(200 * f) + r25(100 * f) + 300 + aer + 100;
  return { title: 'Técnica y suave', total, blocks: [warm, tech, main, cool] };
}

/* Metros de la sesión base (sin ajustar al nivel) */
function swimWorkoutBase(w, k, f) {
  const grow = Math.min(w, 16);
  const head = r25(200 * f) + r25(100 * f) + 100;
  if (k === 2) return head + Math.round((6 + Math.floor(grow / 3)) * f) * (grow >= 9 ? 100 : 50) + 200;
  if (k === 3) return head + r25((400 + grow * 50) * f) + 200;
  return head + 300 + r25((200 + grow * 25) * f);
}

/* Metros que sueles nadar: media de tus últimas 4 sesiones */
export const swimLevel = (swims = []) => {
  const last = [...swims].filter((x) => x.m > 0).sort((a, b) => (a.d < b.d ? 1 : -1)).slice(0, 4);
  return last.length >= 2 ? last.reduce((a, x) => a + x.m, 0) / last.length : 0;
};

/* Texto corto de la sesión (para Hoy, el plan y las listas) */
export function swimSession(w, k = 1, level = 0, focus = '') {
  const s = planSwim(w, k === true ? 1 : Number(k) || 1, level, focus);
  return `Natación · ${s.title} (${s.total.toLocaleString('es-ES')} m)`;
}

/* Ejercicios de técnica que aparecen en una sesión */
export const drillsIn = (s) => DRILLS.filter((d) => s.blocks.some((b) => b.items.some((i) => i.includes(d.n))));

/* =========================================================
   Sesiones por series: el formato que se puede editar.
   Una serie = { reps, dist, style, rest (segundos), time ('mm:ss' opcional), block }
   ========================================================= */
export const SWIM_STYLES = ['Crol', 'Braza', 'Espalda', 'Mariposa', 'Estilos', 'Patada', 'Pull buoy', 'Técnica'];

/* Enfoques: cada uno con su forma de entrenar */
export const FOCUS = {
  velocidad: { n: 'Velocidad', d: 'Para bajar tu tiempo: series cortas y rápidas, con descanso largo para salir a tope en cada una.' },
  resistencia: { n: 'Resistencia', d: 'Para aguantar más metros: series largas a ritmo constante y descansos cortos.' },
  fuerza: { n: 'Fuerza', d: 'Para tener más potencia en el agua: pull buoy, patada y mariposa, con más resistencia en cada brazada.' },
  tecnica: { n: 'Técnica', d: 'Para nadar mejor gastando menos: ejercicios de técnica y nado suave contando brazadas.' }
};

let seq = 0;
const S = (reps, dist, style, rest = 0, block = 'Principal', note = '') => ({ id: `s${Date.now().toString(36)}${(seq += 1)}`, reps, dist, style, rest, time: '', block, note });
const fit = (m, unit) => Math.max(1, Math.round(m / unit));

/**
 * Sesión con un enfoque, ajustada a los metros que quieras nadar.
 * @param {'velocidad'|'resistencia'|'fuerza'|'tecnica'} focus
 * @param {number} meters metros totales aproximados (800-6000)
 */
export function focusWorkout(focus, meters = 2000) {
  const M = Math.max(800, Math.min(6000, Number(meters) || 2000));
  const warmM = M >= 2500 ? 400 : 300;
  const warm = [S(1, warmM, 'Crol', 30, 'Calentamiento', 'suave'), S(4, 50, 'Estilos', 15, 'Calentamiento', 'progresivo')];
  const cool = [S(1, M >= 2500 ? 200 : 100, 'Espalda', 0, 'Vuelta a la calma', 'muy suave')];
  const fixed = warmM + 200 + cool[0].dist;
  const left = Math.max(300, M - fixed);
  let main = [];
  if (focus === 'velocidad') {
    const sprint = fit(left * 0.25, 25);
    const fast = fit(left * 0.55, 50);
    main = [
      S(fast, 50, 'Crol', 40, 'Principal', 'fuerte: mismo tiempo en todas'),
      S(sprint, 25, 'Crol', 30, 'Principal', 'a tope, sin respirar los últimos 5 m'),
      S(1, Math.max(100, Math.round((left - fast * 50 - sprint * 25) / 50) * 50), 'Crol', 0, 'Principal', 'suave para soltar')
    ];
  } else if (focus === 'resistencia') {
    if (left >= 1600) {
      const n = fit((left - 400) / 400, 1);
      main = [S(n, 400, 'Crol', 30, 'Principal', 'ritmo constante'), S(4, 100, 'Crol', 15, 'Principal', 'un poco más rápido')];
    } else {
      const n = fit(left / 200, 1);
      main = [S(n, 200, 'Crol', 20, 'Principal', 'ritmo constante, respiración cada 3')];
    }
  } else if (focus === 'fuerza') {
    const pull = fit(left * 0.4, 100);
    const kick = fit(left * 0.25, 50);
    const fly = fit(left * 0.1, 25);
    main = [
      S(pull, 100, 'Pull buoy', 20, 'Principal', 'con palas si tienes'),
      S(kick, 50, 'Patada', 20, 'Principal', 'con tabla, fuerte'),
      S(fly, 25, 'Mariposa', 30, 'Principal', 'potente, aunque sea corto'),
      S(Math.max(1, Math.round((left - pull * 100 - kick * 50 - fly * 25) / 50)), 50, 'Crol', 20, 'Principal', 'fuerte, brazada larga')
    ];
  } else {
    const drills = ['Crol a un brazo', 'Alcance (catch-up)', 'Puño cerrado', 'Toque de cadera y axila'];
    const per = left >= 1200 ? 4 : 2;
    const used = drills.length * per * 50;
    main = [
      ...drills.map((d) => S(per, 50, 'Técnica', 20, 'Técnica', d)),
      S(Math.max(1, Math.round((left - used) / 100)), 100, 'Crol', 15, 'Principal', 'suave, cuenta brazadas y que sean pocas')
    ];
  }
  const sets = [...warm, ...main.filter((x) => x.reps > 0), ...cool];
  return { title: FOCUS[focus]?.n || 'Sesión', focus, sets, total: setsTotal(sets) };
}

/* Convierte una sesión del plan (por bloques de texto) en series editables */
export function workoutToSets(wk) {
  const sets = [];
  wk.blocks.forEach((b) =>
    b.items.forEach((it) => {
      const m = it.match(/^(?:(\d+) × )?(\d+) m (.+?)(?: \(descansa (\d+)"\))?$/);
      if (!m) return;
      const txt = m[3];
      const style = /patada/i.test(txt) ? 'Patada' : /pull/i.test(txt) ? 'Pull buoy' : /espalda/i.test(txt) ? 'Espalda' : /\bbraza\b/i.test(txt) && !/espalda/i.test(txt) ? 'Braza' : DRILLS.some((d) => txt.includes(d.n)) ? 'Técnica' : 'Crol';
      const rest = m[4] ? Number(m[4]) : /Descansa (\d+)/.test(b.items.join(' ')) ? Number(b.items.join(' ').match(/Descansa (\d+)/)[1]) : 0;
      const note = txt.replace(/^crol /, '').replace(/^Pull buoy$/, '');
      sets.push(S(Number(m[1] || 1), Number(m[2]), style, rest, b.name, note));
    })
  );
  return sets;
}

export const setsTotal = (sets = []) => sets.reduce((a, s) => a + (Number(s.reps) || 0) * (Number(s.dist) || 0), 0);
export const setText = (s) => `${s.reps > 1 ? `${s.reps} × ` : ''}${s.dist} m ${s.style}${s.note ? ` · ${s.note}` : ''}${s.time ? ` · ${s.time}` : ''}${s.rest ? ` (descansa ${s.rest}")` : ''}`;

/* Estilo que más metros tiene (para el historial) */
export function mainStyle(sets = []) {
  const by = {};
  sets.forEach((s) => (by[s.style] = (by[s.style] || 0) + s.reps * s.dist));
  const keys = Object.keys(by);
  if (!keys.length) return 'Crol';
  const top = keys.sort((a, b) => by[b] - by[a])[0];
  return keys.length > 1 && by[top] < setsTotal(sets) * 0.7 ? 'Mixto' : top;
}

/* Resumen corto: «1.000 Crol · 500 Mariposa» */
export function setsSummary(sets = []) {
  const by = {};
  sets.forEach((s) => (by[s.style] = (by[s.style] || 0) + s.reps * s.dist));
  return Object.entries(by)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${v.toLocaleString('es-ES')} ${k}`)
    .join(' · ');
}

/* Una sesión de series vista por bloques (para pintarla como las del plan) */
export function setsToBlocks(sets = []) {
  const out = [];
  sets.forEach((s) => {
    const last = out[out.length - 1];
    if (last && last.name === s.block) last.items.push(setText(s));
    else out.push({ name: s.block || 'Principal', items: [setText(s)] });
  });
  return out;
}

/**
 * La sesión del plan con tu nivel y, si has elegido un enfoque, con ese enfoque
 * (mismos metros que tocarían esa semana). Devuelve también las series editables.
 */
export function planSwim(w, k = 1, level = 0, focus = '') {
  const base = swimWorkout(w, k, level);
  if (focus && FOCUS[focus]) {
    const fw = focusWorkout(focus, base.total);
    return { title: fw.title, total: fw.total, blocks: setsToBlocks(fw.sets), sets: fw.sets, focus };
  }
  return { ...base, sets: workoutToSets(base) };
}
