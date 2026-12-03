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
export function swimSession(w, k = 1, level = 0) {
  const s = swimWorkout(w, k === true ? 1 : Number(k) || 1, level);
  return `Natación · ${s.title} (${s.total.toLocaleString('es-ES')} m)`;
}

/* Ejercicios de técnica que aparecen en una sesión */
export const drillsIn = (s) => DRILLS.filter((d) => s.blocks.some((b) => b.items.some((i) => i.includes(d.n))));
