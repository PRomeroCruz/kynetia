import { ROUTINES } from './plan.js';
import { FOODS } from './foods.js';
import { addDays, dowOf } from '../lib/dates.js';
import { goalName } from '../lib/progress.js';

/* =========================================================
   Cuenta de demostración
   Genera 10 semanas de datos creíbles (gimnasio, carrera,
   natación, peso, medidas, comida, hábitos, Hyrox y objetivos)
   que terminan el día de hoy. Siempre salen los mismos datos
   para el mismo día (generador pseudoaleatorio con semilla).
   ========================================================= */

export const DEMO_EMAIL = 'demo@kynetia.app';
export const DEMO_NAME = 'Álex (demo)';
const WEEKS = 10;

/* Pseudoaleatorio con semilla (mulberry32) */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Peso de partida de cada ejercicio (kg) hace 10 semanas */
const BASE = {
  'Press banca en Smith': 62.5, 'Press inclinado con mancuernas': 24, 'Press de hombros con mancuernas': 20, 'Elevación lateral en máquina': 30,
  'Aperturas en máquina': 45, 'Extensión de tríceps en polea': 27.5, 'Face pull': 25, 'Sentadilla hack': 100, 'Press de piernas': 180,
  'Zancada búlgara': 16, 'Extensión de pierna': 50, 'Curl femoral tumbado': 40, 'Gemelo sentado': 50, 'Press militar en máquina': 40,
  'Elevación lateral a un brazo en polea': 7.5, 'Curl predicador en máquina': 30, 'Press francés o fondos': 25, 'Curl martillo': 14,
  'Extensión de tríceps a un brazo en polea': 10, 'Curl inclinado con mancuernas': 10, 'Jalón al pecho': 60, 'Peso muerto rumano': 85,
  'Rotación landmine': 15, 'Press inclinado en Smith': 55, 'Press banca con mancuernas o fondos': 26, 'Elevación lateral': 9,
  'Curl con barra': 30, 'Remo sentado agarre en V': 60, 'Peso muerto': 120, 'Wall balls': 6, 'Farmer carry': 24
};
const NO_KG = new Set(['Plancha', 'Zancadas con saco', 'Remo o SkiErg', 'Trineo empuje + arrastre', 'Burpees con salto']);

/* Semana tipo: lunes pierna, martes torso + carrera, miércoles torso + natación,
   jueves pierna, viernes torso + carrera, sábado Hyrox + carrera, domingo descanso */
const WEEK = [{ gym: 'P1' }, { gym: 'T1', run: 'suave' }, { gym: 'T2', swim: true }, { gym: 'P2' }, { gym: 'T3', run: 'calidad' }, { gym: 'HX', run: 'larga' }, {}];

const food = (n, g, m) => {
  const f = FOODS.find((x) => x.n === n);
  if (!f) return null;
  return { n, g, m, k: (f.k * g) / 100, p: (f.p * g) / 100, c: (f.c * g) / 100, f: (f.f * g) / 100 };
};

/* Menús que se van alternando: [alimento, gramos, comida] */
const MENUS = [
  [['Avena', 80, 'Desayuno'], ['Leche semidesnatada (ml)', 300, 'Desayuno'], ['Plátano', 120, 'Desayuno'], ['Cola Cao (polvo)', 15, 'Desayuno'], ['Bocadillo de jamón', 200, 'Media mañana'], ['Arroz (cocido)', 300, 'Comida'], ['Pechuga de pollo', 220, 'Comida'], ['Aceite de oliva', 15, 'Comida'], ['Ensalada', 150, 'Comida'], ['Yogur proteico', 200, 'Merienda'], ['Nueces', 30, 'Merienda'], ['Salmón', 180, 'Cena'], ['Patata', 300, 'Cena'], ['Verdura variada', 200, 'Cena']],
  [['Pan integral', 100, 'Desayuno'], ['Huevo', 120, 'Desayuno'], ['Aguacate', 60, 'Desayuno'], ['Zumo de naranja (ml)', 250, 'Desayuno'], ['Yogur griego', 125, 'Media mañana'], ['Arándanos', 80, 'Media mañana'], ['Pasta (cocida)', 320, 'Comida'], ['Carne picada mixta', 180, 'Comida'], ['Tomate', 150, 'Comida'], ['Leche entera (ml)', 600, 'Merienda'], ['Crema de avena', 100, 'Merienda'], ['Crema de cacahuete', 10, 'Merienda'], ['Plátano', 120, 'Merienda'], ['Merluza', 200, 'Cena'], ['Boniato', 250, 'Cena'], ['Aceite de oliva', 10, 'Cena']],
  [['Tostadas de pan', 60, 'Desayuno'], ['Queso fresco batido 0%', 250, 'Desayuno'], ['Miel', 20, 'Desayuno'], ['Kiwi', 150, 'Desayuno'], ['Barrita de proteína', 60, 'Media mañana'], ['Lentejas (cocidas)', 350, 'Comida'], ['Arroz (cocido)', 200, 'Comida'], ['Lomo de cerdo', 150, 'Comida'], ['Pan', 60, 'Comida'], ['Proteína whey', 35, 'Merienda'], ['Leche semidesnatada (ml)', 300, 'Merienda'], ['Tortitas de arroz', 40, 'Merienda'], ['Plátano', 120, 'Merienda'], ['Tortilla de trigo (wrap)', 120, 'Cena'], ['Pavo en lonchas', 120, 'Cena'], ['Queso en lonchas', 40, 'Cena'], ['Ensalada', 100, 'Cena']]
];

export function buildDemo(todayISO) {
  const r = rng(Number(todayISO.replaceAll('-', '')));
  const rand = (a, b) => a + r() * (b - a);
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const round = (n, step) => Math.round(n / step) * step;
  let id = 0;
  const nid = (p) => `${p}demo${(id++).toString(36)}`;

  const first = addDays(todayISO, -WEEKS * 7);
  const days = Array.from({ length: WEEKS * 7 }, (_, i) => addDays(first, i)); // hasta ayer
  const workouts = [];
  const runs = [];
  const swims = [];
  const body = [];
  const measures = [];
  const foodLog = {};
  const habits = {};

  days.forEach((d, i) => {
    const week = Math.floor(i / 7); // 0 … 9
    const deload = week === 4;
    const plan = WEEK[dowOf(d)];
    const skipped = r() < 0.07; // algún día se falla, como en la vida real
    const gain = 1 + week * 0.012; // ~1,2 % más fuerte cada semana

    // Gimnasio
    if (plan.gym && !skipped) {
      const rt = ROUTINES[plan.gym];
      const ex = rt.ex.map(([n, sets, reps]) => {
        const nSets = deload ? Math.max(2, sets - 1) : sets;
        const top = parseInt(reps, 10) || 10;
        const noKg = NO_KG.has(n);
        const kg = noKg ? null : round((BASE[n] || 20) * gain * (deload ? 0.9 : 1), n.includes('mancuernas') || n.includes('un brazo') || n === 'Curl martillo' || n === 'Elevación lateral' ? 1 : 2.5);
        return {
          n,
          sets: Array.from({ length: nSets }, (_, s) => ({ kg, r: noKg ? (n === 'Plancha' ? 45 : top) : Math.max(4, top - (s === nSets - 1 ? 1 : 0) - (r() < 0.25 ? 1 : 0)), ok: true }))
        };
      });
      workouts.push({ id: nid('w'), d, ts: Date.parse(`${d}T19:30:00`), rut: plan.gym, rn: rt.n, ex, nota: r() < 0.12 ? pick(['Muy buenas sensaciones', 'Algo cansado del trabajo', 'Récord en el primer ejercicio', 'Gimnasio lleno, cambié el orden']) : '', dur: Math.round(rand(55, 80)) * 60 });
    }

    // Carrera: el ritmo mejora de ~6:10 a ~5:25 min/km en las 10 semanas
    if (plan.run && !(skipped && r() < 0.6)) {
      const pace = 6.15 - week * 0.08 + rand(-0.1, 0.1);
      const km =
        plan.run === 'larga' ? round(5 + week * 0.55 + rand(-0.3, 0.3), 0.1) : plan.run === 'calidad' ? round(5 + rand(0, 1.5), 0.1) : round(4 + week * 0.2 + rand(0, 1), 0.1);
      const t = plan.run === 'larga' ? (week >= 6 && dowOf(d) === 5 && week % 2 === 0 ? 'Rondas Hyrox' : 'Larga') : plan.run === 'calidad' ? 'Series' : 'Suave';
      runs.push({ id: nid('r'), d, t, km, min: round(km * (t === 'Series' ? pace - 0.35 : pace), 0.5), rpe: t === 'Suave' ? 5 : t === 'Larga' ? 6 : 8, nota: '' });
    }

    // Natación
    if (plan.swim && !skipped && week % 3 !== 2) swims.push({ id: nid('s'), d, t: 'Crol', m: round(800 + week * 60 + rand(0, 200), 50), min: Math.round(rand(22, 32)), nota: '' });

    // Peso: volumen limpio de 76,4 a ~78,6 kg (unos 250 g por semana, con ruido de agua y sal)
    if ([0, 2, 4, 6].includes(dowOf(d)) || r() < 0.15) body.push({ id: nid('b'), d, peso: Math.round((76.4 + i * 0.032 + rand(-0.35, 0.35)) * 10) / 10 });

    // Medidas cada dos semanas
    if (dowOf(d) === 6 && week % 2 === 1)
      measures.push({ id: nid('m'), d, pecho: round(101 + week * 0.25, 0.5), hombros: round(117 + week * 0.3, 0.5), brazo: round(36 + week * 0.12, 0.1), cintura: round(81 + week * 0.05, 0.5), muslo: round(57 + week * 0.15, 0.5) });

    // Comida: casi todos los días, con algún hueco
    if (r() > 0.08) {
      const menu = MENUS[i % MENUS.length];
      foodLog[d] = menu
        .filter(() => r() > 0.04)
        .map(([n, g, m]) => food(n, Math.round(g * rand(0.86, 1.0)), m))
        .filter(Boolean)
        .map((x) => ({ id: nid('f'), ...x }));
    }

    // Hábitos
    habits[d] = {
      agua: Math.round(rand(11.6, 15)),
      sueno: round(rand(7.1, 8.6), 0.5),
      pasos: Math.round(rand(8200, 14000) / 100) * 100,
      crea: r() > 0.1 || undefined,
      energia: Math.max(1, Math.min(5, Math.round(rand(2.5, 5)))),
      agujetas: Math.round(rand(1, 3.6))
    };
    Object.keys(habits[d]).forEach((k) => habits[d][k] == null && delete habits[d][k]);
  });

  // Hoy: el día va por la mitad (agua y comida de la mañana)
  habits[todayISO] = { agua: 5, sueno: 7.5, crea: true, energia: 4, agujetas: 2 };
  foodLog[todayISO] = MENUS[0].slice(0, 5).map(([n, g, m]) => food(n, g, m)).filter(Boolean).map((x) => ({ id: nid('f'), ...x }));

  // Hyrox: tests de estación y un simulacro
  const at = (w, dw) => addDays(first, w * 7 + dw);
  const hyroxTests = [
    ['ski', 2, 292], ['ski', 7, 276], ['row', 3, 268], ['row', 8, 255], ['wb', 4, 405], ['wb', 9, 372], ['farm', 5, 118], ['bbj', 6, 395], ['lunge', 8, 330]
  ].map(([st, w, sec]) => ({ id: nid('h'), d: at(w, 5), st, sec }));
  const hyroxSims = [{ id: nid('x'), d: at(5, 5), sec: 1 * 3600 + 58 * 60 + 40 }, { id: nid('x'), d: at(9, 5), sec: 1 * 3600 + 51 * 60 + 5 }];

  // Objetivos ya creados, con su punto de partida
  const created = at(1, 0);
  const goals = [
    { type: 'peso', target: 80, start: 76.6, due: '2027-04-14' },
    { type: 'ejercicio', ex: 'Press banca en Smith', target: 85, start: 75.2, due: addDays(created, 84) },
    { type: 'carrera', target: 10, start: 5.2, due: '2027-04-14' },
    { type: 'tiempo', km: 5, target: 25 * 60, start: 30 * 60 + 40, due: addDays(created, 84) },
    { type: 'racha', target: 30, start: 0, due: '' },
    { type: 'hyrox', target: 105 * 60, start: null, due: '2027-04-14' },
    { type: 'sesiones', target: 50, start: 0, due: addDays(created, 70) }
  ].map((g) => ({ id: nid('g'), created, ...g, n: goalName(g) }));

  return {
    version: 1,
    settings: {
      nombre: DEMO_NAME,
      bio: 'Cuenta de ejemplo: 10 semanas preparando el HYROX Málaga.',
      onboarded: true,
      aguaObj: 12,
      pasosObj: 9000,
      suenoObj: 7.5,
      altura: 180,
      edad: 24,
      sexo: 'h',
      objetivo: 'volumen',
      tema: 'oscuro',
      avisos: false,
      evento: { tipo: 'hyrox', nombre: 'HYROX Málaga', fecha: '2027-04-14' }
    },
    body,
    runs,
    workouts,
    food: foodLog,
    habits,
    hyroxTests,
    hyroxSims,
    customExercises: [],
    customRoutines: [],
    customFoods: [],
    templates: null,
    goals,
    measures,
    swims,
    plan: null,
    daySwaps: {}
  };
}
