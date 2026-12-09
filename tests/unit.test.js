/* Pruebas de los cálculos de Kynetia: npm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { e1rm, mmss, parseTime, repRange } from '../src/lib/training.js';
import { bmr, targets } from '../src/lib/metabolism.js';
import { generatePlan } from '../src/lib/generator.js';
import { dayPlan, setActivePlan } from '../src/lib/plan.js';
import { goalProgress, makeGoal, suggestedGoals } from '../src/lib/progress.js';
import { EVENT, START, addDays, mondayOf, weekOf } from '../src/lib/dates.js';
import { buildXlsx } from '../src/lib/xlsx.js';
import { encrypt } from '../server/push.js';
import { EXERCISES } from '../src/data/exercises.js';

const base = (extra = {}) => ({
  settings: { altura: 184, edad: 23, sexo: 'h', objetivo: 'volumen', pasosObj: 8000, ...extra.settings },
  body: [],
  runs: [],
  workouts: [],
  food: {},
  habits: {},
  hyroxTests: [],
  hyroxSims: [],
  measures: [],
  swims: [],
  customRoutines: [],
  ...extra,
  settings: { altura: 184, edad: 23, sexo: 'h', objetivo: 'volumen', pasosObj: 8000, ...(extra.settings || {}) }
});

test('1RM con la fórmula de Epley', () => {
  assert.equal(e1rm(100, 1), 100 * (1 + 1 / 30));
  assert.equal(Math.round(e1rm(100, 10)), 133);
  assert.equal(e1rm(100, 20), e1rm(100, 12), 'como mucho cuenta 12 repeticiones');
  assert.equal(e1rm(0, 10), 0);
});

test('tiempos: texto a segundos y al revés', () => {
  assert.equal(parseTime('4:30'), 270);
  assert.equal(parseTime('1:35:00'), 5700);
  assert.equal(parseTime('abc'), null);
  assert.equal(mmss(270), '4:30');
  assert.equal(mmss(5700), '1:35:00');
  assert.deepEqual(repRange('6-8'), [6, 8]);
});

test('gasto basal (Mifflin-St Jeor y Katch-McArdle)', () => {
  assert.equal(bmr({ peso: 80, altura: 184, edad: 23, sexo: 'h' }), Math.round(800 + 1150 - 115 + 5));
  assert.equal(bmr({ peso: 80, grasa: 15 }), Math.round(370 + 21.6 * 68));
  assert.equal(bmr({ peso: null }), null);
});

test('objetivos de calorías y proteína según el objetivo', () => {
  const s = base({ body: [{ d: '2026-12-01', peso: 80 }] });
  const vol = targets(s);
  const def = targets({ ...s, settings: { ...s.settings, objetivo: 'definir' } });
  assert.ok(vol.k > def.k, 'volumen come más que definición');
  assert.equal(vol.p, 160, '2 g de proteína por kg');
  assert.equal(def.p, 176, '2,2 g por kg al definir');
  assert.equal(targets(base()), null, 'sin peso no hay objetivos');
});

test('generador de plan: rutinas válidas y semana bien repartida', () => {
  for (const cfg of [{}, { split: 'ppl', days: 5 }, { split: 'bro', days: 6, hyrox: false }, { split: 'full', days: 3 }]) {
    const p = generatePlan(cfg);
    const names = Object.values(p.routines).flatMap((r) => r.ex.map((e) => e[0]));
    assert.ok(names.every((n) => EXERCISES[n]), 'todos los ejercicios existen en la biblioteca');
    assert.equal(p.template.length, 7);
    assert.ok(!p.template[6].gym, 'el domingo es descanso');
    // Gimnasio + días de estaciones HYROX (que solo sustituyen al gimnasio si no queda día de descanso)
    const gymDays = p.template.filter((t) => t.gym).length;
    const want = (cfg.days ?? 6) + (cfg.hyrox === false ? 0 : 1);
    assert.equal(gymDays, Math.min(6, want));
    p.template.forEach((t) => {
      if (t.run && t.run !== 'sat' && t.gym) assert.ok(!p.routines[t.gym].n.startsWith('Pierna'), 'nunca se corre el día de pierna');
    });
    Object.values(p.routines).forEach((r) => {
      const sets = r.ex.reduce((a, e) => a + e[1], 0);
      assert.ok(sets >= 15 && sets <= 30, `${r.n}: ${sets} series`);
    });
  }
});

test('plan: la prueba marca las fechas y se pueden cambiar días', () => {
  setActivePlan(base({ settings: { evento: { tipo: 'media', nombre: 'Media de Sevilla', fecha: '2027-02-21' } } }));
  assert.equal(EVENT.nombre, 'Media de Sevilla');
  assert.equal(weekOf('2027-02-21'), 20, 'la prueba cae en la semana 20');
  assert.equal(START, addDays(mondayOf('2027-02-21'), -133));
  const w = 10;
  const mon = addDays(START, (w - 1) * 7);
  const before = [dayPlan(w, 0).gym, dayPlan(w, 1).gym];
  setActivePlan(base({ settings: { evento: { tipo: 'media', nombre: 'Media de Sevilla', fecha: '2027-02-21' } }, daySwaps: { [mon]: addDays(mon, 1), [addDays(mon, 1)]: mon } }));
  assert.deepEqual([dayPlan(w, 0).gym, dayPlan(w, 1).gym], [...before].reverse());
  assert.ok(!/Hyrox/.test(dayPlan(15, 1).run || ''), 'sin HYROX no aparecen rondas Hyrox');
  setActivePlan(base());
});

test('objetivos: cuanto más mejor y cuanto menos mejor', () => {
  const s = base({ runs: [{ d: '2026-12-01', km: 5, min: 30 }] });
  const dist = makeGoal(s, { type: 'carrera', target: 10 });
  assert.equal(goalProgress(s, dist).pct, 0, 'empieza en 5 km');
  const s2 = { ...s, runs: [...s.runs, { d: '2026-12-08', km: 7.5, min: 45 }] };
  assert.equal(goalProgress(s2, dist).pct, 0.5);
  const time = makeGoal(s, { type: 'tiempo', km: 5, target: 27 * 60 });
  assert.equal(goalProgress(s, time).done, false);
  const s3 = { ...s, runs: [...s.runs, { d: '2026-12-10', km: 5, min: 26 }] };
  assert.equal(goalProgress(s3, time).done, true, '26 min cumple «menos de 27»');
  const cut = makeGoal(base({ measures: [{ d: '2026-12-01', cintura: 84 }] }), { type: 'medida', measure: 'cintura', target: 80 });
  assert.equal(goalProgress(base({ measures: [{ d: '2026-12-20', cintura: 82 }] }), cut).pct, 0.5, 'bajar cintura');
  const sugg = suggestedGoals(base({ runs: [{ d: '2026-12-01', km: 3.2, min: 20 }] }));
  assert.ok(!sugg.ahora.some((g) => g.type === 'carrera' && g.target === 3), 'no sugiere lo ya conseguido');
});

test('Excel: es un ZIP válido con sus hojas', async () => {
  const blob = buildXlsx([{ name: 'Prueba', columns: [{ h: 'Fecha', type: 'date' }, { h: 'Kg', type: 'num' }], rows: [['2026-12-01', 72.5]] }]);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  assert.deepEqual([...bytes.slice(0, 4)], [0x50, 0x4b, 0x03, 0x04], 'cabecera ZIP');
  const text = new TextDecoder().decode(bytes);
  assert.ok(text.includes('xl/worksheets/sheet1.xml'));
  assert.ok(text.includes('<v>72.5</v>'));
});

test('notificaciones: cifrado según el ejemplo oficial (RFC 8291)', () => {
  const out = encrypt(
    'When I grow up, I want to be a watermelon',
    { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' },
    { asPrivate: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', salt: 'DGv6ra1nlYgDCS1FRnbzlw' }
  );
  assert.equal(
    out.toString('base64url'),
    'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN'
  );
});

test('objetivos sugeridos según lo que pide cada usuario', async () => {
  const { setActivePlan } = await import('../src/lib/plan.js');
  const { suggestedGoals } = await import('../src/lib/progress.js');
  const { addDays } = await import('../src/lib/dates.js');
  // Usuario de ejemplo: 10 semanas con pesos, carreras y gimnasio
  const days = Array.from({ length: 70 }, (_, i) => addDays('2026-09-23', i));
  const base = {
    settings: { objetivo: 'volumen', altura: 180, edad: 24, sexo: 'h', evento: { tipo: 'hyrox', nombre: 'HYROX', fecha: '2027-04-14' } },
    body: days.filter((_, i) => i % 3 === 0).map((d, i) => ({ id: `b${i}`, d, peso: 76.4 + i * 0.1 })),
    runs: days.filter((_, i) => i % 4 === 1).map((d, i) => ({ id: `r${i}`, d, t: 'Suave', km: 5 + (i % 5), min: 30 + (i % 5) * 6 })),
    workouts: days.filter((_, i) => i % 2 === 0).map((d, i) => ({ id: `w${i}`, d, rut: 'T1', ex: [{ n: 'Press banca en Smith', sets: [{ kg: 60 + i * 0.5, r: 8 }] }] })),
    food: {},
    habits: {},
    hyroxTests: [],
    hyroxSims: [{ id: 'x', d: '2026-11-28', sec: 6600 }],
    customExercises: [],
    customRoutines: [],
    customFoods: [],
    goals: [],
    measures: [{ d: '2026-11-28', brazo: 37, cintura: 81 }],
    swims: [],
    rides: [],
    plan: null
  };
  setActivePlan(base);
  const vol = suggestedGoals(base);
  assert.ok(vol.ahora.find((g) => g.type === 'peso').target > 78.5);
  assert.ok(vol.hyrox.some((g) => g.type === 'hyrox'));
  const def = { ...base, settings: { ...base.settings, objetivo: 'definir', evento: { tipo: 'media', nombre: 'Media', fecha: '2027-03-01' } }, plan: { config: { days: 4, prio: ['brazos'], run: true, hyrox: false } } };
  setActivePlan(def);
  const s = suggestedGoals(def);
  assert.ok(s.ahora.find((g) => g.type === 'peso').target < 78.5);
  assert.ok(!s.hyrox.some((g) => g.type === 'hyrox' || g.type === 'estacion'));
  assert.ok(s.hyrox.some((g) => g.type === 'tiempo' && g.km === 21.1));
  assert.equal(s.ahora.find((g) => g.type === 'ejercicio').why, 'Tu prioridad: brazos');
});

test('plan para cualquier deporte: solo correr, solo bici, gimnasio + bici', async () => {
  const { generatePlan } = await import('../src/lib/generator.js');
  const run = generatePlan({ gym: false, run: true, hyrox: false, swim: false });
  assert.equal(run.template.filter((t) => t.gym).length, 0);
  assert.equal(run.template.filter((t) => t.run).length, 3);
  const bike = generatePlan({ gym: false, run: false, hyrox: false, swim: false, bike: true });
  assert.deepEqual(bike.template.map((t) => t.bike || null).filter(Boolean).sort(), ['a', 'b', 'long']);
  const mix = generatePlan({ days: 4, run: false, hyrox: false, swim: false, bike: true });
  assert.equal(mix.template.filter((t) => t.gym).length, 4);
  assert.equal(mix.template.filter((t) => t.bike).length, 3);
  // Nunca dos sesiones de cardio el mismo día
  assert.ok(mix.template.every((t) => !(t.run && t.bike)));
});

test('sesión en curso: marcar serie pone el descanso y «serie hecha» marca la siguiente', async () => {
  const { toggleSetIn, completeNext, nextPending, draftCounts } = await import('../src/lib/workout.js');
  const draft = { rn: 'Torso', start: 0, ex: [{ n: 'Press militar en máquina', reps: '8-10', sets: [{ kg: 27.5, r: null, ok: false }, { kg: 27.5, r: null, ok: false }] }] };
  const a = toggleSetIn(draft, 0, 0, 1000);
  assert.equal(a.ex[0].sets[0].ok, true);
  assert.equal(a.ex[0].sets[0].r, 10); // pone las reps del rango si no las has escrito
  assert.ok(a.rest.end > 1000 && a.rest.token);
  assert.deepEqual(nextPending(a), { i: 0, j: 1 });
  const b = completeNext(a, 2000);
  assert.deepEqual(draftCounts(b), { done: 2, total: 2 });
  assert.equal(nextPending(b), null);
  assert.equal(draft.ex[0].sets[0].ok, false); // no cambia la sesión original
});

test('asistente de dieta: calorías, comidas y filtros', async () => {
  const { generateDiet, rerollMeal } = await import('../src/lib/dietplan.js');
  const o = { kcal: 2600, comidas: 5, enfoque: 'proteina', semilla: 3 };
  const plan = generateDiet(o);
  assert.equal(plan.meals.length, 5);
  assert.ok(Math.abs(plan.total.k - 2600) / 2600 < 0.12, `kcal ${plan.total.k}`);
  assert.ok(plan.meals.every((m) => m.items.every((x) => x.g >= 5 && x.g % 5 === 0)));
  const vegan = generateDiet({ ...o, dieta: 'vegana', alergias: ['soja'], evitar: 'garbanzos' });
  const names = vegan.meals.flatMap((m) => m.items.map((x) => x.n)).join(' ');
  assert.doesNotMatch(names, /Pollo|Atún|Huevo|Leche|Yogur|Tofu|Garbanzos/, names);
  const other = rerollMeal(plan, 2, o, 99);
  assert.notEqual(other.meals[2].n, plan.meals[2].n, 'cambiar plato da otro distinto');
});

test('asistente de entrenamiento: días, lesiones y material', async () => {
  const { generateTraining } = await import('../src/lib/trainplan.js');
  const { EXERCISES } = await import('../src/data/exercises.js');
  const r = generateTraining({ objetivo: 'fuerza', dias: 4, minutos: 60, material: ['gym'], lesiones: ['hombro'] });
  assert.equal(r.days.length, 4);
  const all = r.days.flatMap((d) => d.items.map((x) => x.n));
  assert.ok(all.every((n) => EXERCISES[n]), 'solo ejercicios de la biblioteca');
  assert.ok(!all.some((n) => /Press (banca|militar|de hombros|Arnold)/.test(n)), 'nada que cargue el hombro');
  const casa = generateTraining({ objetivo: 'resistencia', dias: 3, minutos: 40, material: ['bw'] });
  assert.ok(casa.days.every((d) => d.items.length >= 3 && d.min <= 45));
  assert.ok(!casa.days.flatMap((d) => d.items.map((x) => x.n)).some((n) => /barra|máquina|polea/i.test(n)));
});

test('alimentos: hay pimientos y Nocilla, sin nombres repetidos', async () => {
  const { FOODS } = await import('../src/data/foods.js');
  const names = FOODS.map((f) => f.n.toLowerCase());
  assert.ok(FOODS.length > 300);
  assert.equal(new Set(names).size, names.length);
  assert.ok(FOODS.some((f) => f.n === 'Nocilla') && FOODS.some((f) => /^Pimiento/.test(f.n)));
  assert.ok(FOODS.every((f) => f.k >= 0 && f.p >= 0 && f.c >= 0 && f.f >= 0 && f.g > 0));
});

test('récord al momento: solo si superas tu mejor marca y la de hoy', async () => {
  const { setRecord } = await import('../src/lib/workout.js');
  const workouts = [{ d: '2026-11-20', ex: [{ n: 'Press banca', sets: [{ kg: 80, r: 6 }] }] }];
  const draft = { ex: [{ n: 'Press banca', reps: '6-8', sets: [{ kg: 80, r: 6, ok: false }, { kg: 82.5, r: 6, ok: false }, { kg: 82.5, r: 6, ok: false }] }] };
  assert.equal(setRecord(workouts, draft, 0, 0), null, 'igualar no es récord');
  const rec = setRecord(workouts, draft, 0, 1);
  assert.equal(rec.kg, 82.5);
  assert.equal(rec.prev.kg, 80);
  draft.ex[0].sets[1].ok = true;
  assert.equal(setRecord(workouts, draft, 0, 2), null, 'la misma marca otra vez hoy no avisa de nuevo');
  assert.equal(setRecord([], draft, 0, 1), null, 'la primera vez no cuenta como récord');
});

test('resumen semanal: domingo la semana actual, lunes la anterior, con récords', async () => {
  const { weeklySummary } = await import('../src/lib/weekly.js');
  const st = base({
    workouts: [
      { d: '2026-11-24', ex: [{ n: 'Sentadilla', sets: [{ kg: 100, r: 5 }] }] },
      { d: '2026-12-02', ex: [{ n: 'Sentadilla', sets: [{ kg: 105, r: 5 }, { kg: 100, r: 5 }] }] }
    ],
    runs: [{ d: '2026-12-01', km: 8 }]
  });
  assert.equal(weeklySummary(st, '2026-12-03'), null, 'un jueves no sale');
  const sun = weeklySummary(st, '2026-12-06');
  assert.equal(sun.from, '2026-11-30');
  assert.equal(sun.kg, 1025);
  assert.equal(sun.run, 8);
  assert.equal(sun.records[0].n, 'Sentadilla');
  assert.equal(sun.prev.kg, 500);
  assert.equal(weeklySummary(st, '2026-12-07').from, '2026-11-30');
});

test('lecciones: 36 frases, cada una con su dios y sin repetir dios dos días seguidos', async () => {
  const { LESSONS } = await import('../src/data/lessons.js');
  assert.equal(LESSONS.length, 36);
  LESSONS.forEach((l, i) => {
    assert.ok(l.q && l.a && l.l && l.g, `lección ${i} completa`);
    assert.notEqual(l.g, LESSONS[(i + 1) % LESSONS.length].g);
  });
  assert.equal(new Set(LESSONS.map((l) => l.g)).size, 12);
});

test('preparación del día: sube con buen sueño y energía, baja con agujetas y carga', async () => {
  const { readiness } = await import('../src/lib/readiness.js');
  const st = base({ workouts: [], runs: [] });
  const good = readiness(st, '2026-12-03', { sueno: 8, energia: 5, agujetas: 1 });
  const bad = readiness(st, '2026-12-03', { sueno: 5, energia: 1, agujetas: 5 });
  assert.ok(good.score >= 90 && good.tone === 'top');
  assert.ok(bad.score < 40 && bad.tone === 'low');
  const busy = base({ workouts: [{ d: '2026-12-01', ex: [] }, { d: '2026-12-02', ex: [] }], runs: [{ d: '2026-12-02', km: 8 }] });
  assert.ok(readiness(busy, '2026-12-03', { sueno: 8, energia: 5, agujetas: 1 }).score < good.score);
  assert.equal(readiness(st, '2026-12-03', {}).missing, 3);
});

test('plan: días a elegir de cada deporte', () => {
  const p = generatePlan({ gym: true, days: 4, run: true, runDays: 4, hyrox: false, bike: true, bikeDays: 2, swim: true, swimDays: 3 });
  const count = (k) => p.template.filter((t) => t[k]).length;
  assert.equal(p.template.filter((t) => t.gym).length, 4);
  assert.equal(count('run'), 4);
  assert.equal(count('bike'), 2);
  assert.equal(count('swim'), 3);
  const solo = generatePlan({ gym: false, run: false, hyrox: false, bike: false, swim: true, swimDays: 2 });
  assert.deepEqual(solo.template.map((t) => t.swim || 0).filter(Boolean).sort(), [1, 2]);
  const hx = generatePlan({ gym: true, days: 3, hyrox: true, hyroxDays: 2, run: false, swim: false });
  assert.equal(hx.template.filter((t) => t.gym === 'HX').length, 2, 'dos días de estaciones');
  assert.equal(generatePlan({ days: 9 }).config.days, 6, 'los días se limitan al rango');
});

test('natación: sesiones con ejercicios y adaptadas al nivel', async () => {
  const { swimWorkout, swimLevel } = await import('../src/lib/swim.js');
  const a = swimWorkout(5, 1);
  assert.ok(a.blocks.length >= 3 && a.total > 500);
  const fuerte = swimWorkout(5, 3, 2500);
  assert.ok(fuerte.total > swimWorkout(5, 3).total, 'si nadas más, la sesión es más larga');
  assert.ok(swimWorkout(4, 2).total < swimWorkout(5, 2).total, 'la semana de descarga baja el volumen');
  assert.equal(swimLevel([{ d: '2026-12-01', m: 2000 }, { d: '2026-11-28', m: 1800 }]), 1900);
});

test('objetivos de natación, bici y kilómetros por semana', async () => {
  const { goalValue, goalName } = await import('../src/lib/progress.js');
  const st = base({ swims: [{ d: '2026-12-01', m: 1500, min: 30 }], rides: [{ d: '2026-12-02', km: 60, min: 120 }], runs: [{ d: '2026-11-30', km: 8 }, { d: '2026-12-02', km: 10 }] });
  assert.equal(goalValue(st, { type: 'natacion' }), 1500);
  assert.equal(goalValue(st, { type: 'nadoTiempo', m: 1000 }), 1200);
  assert.equal(goalValue(st, { type: 'bici' }), 60);
  assert.equal(goalValue(st, { type: 'biciVel' }), 30);
  assert.equal(goalValue(st, { type: 'kmSemana' }), 18);
  assert.match(goalName({ type: 'nadoTiempo', m: 1500, target: 1800 }), /1\.?500 m nadando en menos de 30:00/);
});

test('plan: hasta 6 días de cada deporte (con dobles sesiones si hace falta)', () => {
  const p = generatePlan({ gym: false, run: true, runDays: 6, bike: true, bikeDays: 6, swim: true, swimDays: 6, hyrox: false });
  for (const k of ['run', 'bike', 'swim']) assert.equal(p.template.filter((t) => t[k]).length, 6, `${k}: 6 días`);
  assert.equal(generatePlan({ hyrox: true, hyroxDays: 6, gym: false }).template.filter((t) => t.gym === 'HX').length, 6);
});

test('natación: enfoques y series editables', async () => {
  const { focusWorkout, setsTotal, mainStyle, setsSummary, planSwim } = await import('../src/lib/swim.js');
  for (const f of ['velocidad', 'resistencia', 'fuerza', 'tecnica']) {
    const w = focusWorkout(f, 2000);
    assert.ok(Math.abs(w.total - 2000) <= 250, `${f}: ${w.total} m`);
    assert.equal(w.total, setsTotal(w.sets));
  }
  assert.ok(focusWorkout('fuerza', 2000).sets.some((s) => s.style === 'Mariposa'));
  const sets = [{ reps: 1, dist: 1000, style: 'Crol' }, { reps: 1, dist: 500, style: 'Mariposa' }];
  assert.equal(setsTotal(sets), 1500);
  assert.equal(mainStyle(sets), 'Mixto');
  assert.match(setsSummary(sets), /Crol · 500 Mariposa/);
  const plan = planSwim(5, 2);
  assert.equal(setsTotal(plan.sets), plan.total, 'la sesión del plan se puede editar sin perder metros');
  assert.equal(planSwim(5, 2, 0, 'resistencia').title, 'Resistencia');
});

test('frases de Hoy: según tus deportes y sin repetir la anterior', async () => {
  const { quotePool, nextQuote, QUOTES } = await import('../src/data/quotes.js');
  const pool = quotePool(['swim'], ['swim']);
  assert.ok(pool.some((x) => QUOTES.swim.includes(x.q)));
  assert.ok(!pool.some((x) => QUOTES.bike.includes(x.q)), 'no salen frases de deportes que no haces');
  let prev = null;
  for (let i = 0; i < 30; i += 1) {
    const q = nextQuote(pool, prev);
    assert.notEqual(q.q, prev?.q);
    prev = q;
  }
});

test('plan corto: si la prueba está cerca, empiezas en la semana 1 de las que quedan', async () => {
  const d = await import('../src/lib/dates.js');
  d.setEvent({ tipo: '10k', nombre: '10K', fecha: '2027-02-14' }, '2026-12-03');
  assert.equal(d.TOTAL, 11);
  assert.equal(d.weekLabel(d.weekOf('2026-12-03')), 'Semana 1 de 11');
  assert.equal(d.weekLabel(d.weekOf('2027-02-14')), 'Semana 11 de 11');
  assert.equal(d.PLAN_START, '2026-11-30');
  d.setEvent({ tipo: 'hyrox', nombre: 'HYROX', fecha: '2027-04-14' }, '2026-12-01');
  assert.equal(d.TOTAL, 20, 'con 20 semanas o más, el plan es de 20');
  d.setEvent({ tipo: '10k', nombre: '10K', fecha: '2027-02-14' });
  assert.equal(d.TOTAL, 20, 'sin fecha de inicio se mantiene el plan de 20');
  d.setEvent(null);
});

test('amigos: resumen sin datos privados y comparación', async () => {
  const { friendStats, winner, sharedLifts, fmtMinutes, compare } = await import('../src/lib/friends.js');
  const st = base({
    workouts: [{ id: 'w', d: '2026-12-01', rut: 'L', ex: [{ n: 'Press banca con barra', sets: [{ kg: 80, r: 5, ok: true }] }] }],
    runs: [{ id: 'r', d: '2026-12-02', km: 10, min: 50 }],
    body: [{ d: '2026-12-01', peso: 80 }]
  });
  const s = friendStats(st, '2026-12-03');
  assert.equal(s.run.km30, 10);
  assert.equal(s.run.best10k, 50);
  assert.equal(s.run.best5k, 25);
  assert.equal(s.run.pace30, 5);
  // Solo se compara lo que compartís
  const swimmer = { ...s, sports: ['swim'] };
  assert.equal(compare({ ...s, sports: ['gym', 'run'] }, swimmer).sections.length, 0, 'sin deporte en común no sale nada');
  const c = compare({ ...s, sports: ['gym', 'swim'] }, { ...s, sports: ['swim', 'run'] });
  assert.deepEqual(c.shared, ['swim']);
  assert.equal(c.sections.some((x) => x.id === 'gym'), false);
  assert.equal(c.lifts.length, 0);
  assert.equal(s.general.weeks.length, 8);
  // Privacidad: lo que ocultas no sale
  const hid = friendStats({ ...st, settings: { ...st.settings, deportes: ['gym', 'run'], ocultarAmigos: ['run'] } }, '2026-12-03');
  assert.deepEqual(hid.sports, ['gym']);
  assert.equal(hid.run, null);
  // Retos: solo cuenta lo de esos días
  const { challengeScore, challengeOptions } = await import('../src/lib/friends.js');
  assert.equal(challengeScore(st, 'runKm', '2026-12-02', '2026-12-08'), 10);
  assert.equal(challengeScore(st, 'runKm', '2026-12-03', '2026-12-08'), 0);
  assert.equal(challengeScore(st, 'sessions', '2026-12-01', '2026-12-02'), 2);
  assert.deepEqual(challengeOptions(['run']).map(([k]) => k), ['sessions', 'hours', 'runKm']);
  assert.ok(s.lifts['Press banca con barra'] > 80);
  assert.equal(JSON.stringify(s).includes('peso'), false, 'nunca va el peso corporal');
  assert.equal(winner(25, 27, false), 1);
  assert.equal(winner(10, 12, true), -1);
  assert.deepEqual(sharedLifts({ A: 100, B: 50 }, { A: 90 }).map((x) => x.n), ['A']);
  assert.equal(fmtMinutes(62.5), '1:02:30');
});

test('descanso: el de la rutina manda, luego el guardado y luego el recomendado', async () => {
  const { restOf, newDraft, toggleSetIn } = await import('../src/lib/workout.js');
  assert.equal(restOf({ n: 'Plancha', rest: 30 }), 30);
  assert.equal(restOf({ n: 'Plancha' }, { Plancha: 75 }), 75);
  assert.equal(restOf({ n: 'Plancha' }), 45);
  const d = newDraft('L', []);
  d.ex.push({ n: 'Plancha', reps: '', rest: 20, sets: [{ kg: null, r: null, ok: false }] });
  assert.equal(toggleSetIn(d, 0, 0, 1000).rest.total, 20);
});

test('plan corto comprimido: empieza en Base y acaba en la semana de la prueba', async () => {
  const d = await import('../src/lib/dates.js');
  const { phaseOf } = await import('../src/lib/plan.js');
  d.setEvent({ tipo: '10k', nombre: '10K', fecha: '2027-02-14' }, '2026-12-03');
  const weeks = Array.from({ length: d.TOTAL }, (_, i) => d.progWeek(d.OFFSET + i + 1));
  assert.equal(weeks[0], 1, 'la semana 1 es la 1 del plan base (Base)');
  assert.equal(weeks.at(-1), 20);
  assert.equal(weeks.at(-2), 19);
  assert.ok(weeks.every((w, i) => i === 0 || w > weeks[i - 1]), 'siempre avanza');
  assert.equal(phaseOf(d.OFFSET + 1).n.includes('Hyrox'), false);
  d.setEvent(null);
});

test('otros deportes en el plan y en la misión', async () => {
  const { generatePlan } = await import('../src/lib/generator.js');
  const p = generatePlan({ gym: true, days: 3, run: false, hyrox: false, swim: false, other: true, otherSport: 'padel', otherDays: 2 });
  assert.equal(p.template.filter((t) => t.other === 'padel').length, 2);
  const { activityKcal } = await import('../src/data/sports.js');
  assert.ok(activityKcal({ s: 'futbol', min: 90 }, 75) > 700);
});

test('logros: solo los de tus deportes', async () => {
  const { badges } = await import('../src/lib/progress.js');
  const { generatePlan } = await import('../src/lib/generator.js');
  const st = base({ plan: generatePlan({ gym: false, run: false, hyrox: false, swim: true, swimDays: 3 }), swims: [{ id: 's', d: '2026-12-01', m: 1600 }] });
  const ids = badges(st).map((b) => b.id);
  assert.ok(ids.includes('n1500') && badges(st).find((b) => b.id === 'n1500').done);
  assert.ok(!ids.includes('k5') && !ids.includes('hyrox') && !ids.includes('primera'), ids.join());
  assert.ok(ids.includes('r7'), 'los generales salen siempre');
});

test('lista de la compra del asistente de dieta', async () => {
  const { shoppingList } = await import('../src/lib/dietplan.js');
  const plan = { meals: [{ items: [{ n: 'Arroz', g: 80 }, { n: 'Leche (ml)', g: 300 }] }, { items: [{ n: 'Arroz', g: 100 }] }] };
  const l = shoppingList(plan, 7);
  assert.deepEqual(l.map((x) => [x.n, x.amount]), [['Arroz', '1,3 kg'], ['Leche', '2,1 l']]);
  assert.equal(shoppingList(plan, 1)[0].amount, '180 g');
});

test('plan que se reajusta: propone mover la sesión saltada a un día libre', async () => {
  const { missedProposal, swapDays } = await import('../src/lib/adapt.js');
  const { setActivePlan } = await import('../src/lib/plan.js');
  const { addDays } = await import('../src/lib/dates.js');
  // Plan: carrera el lunes y nada el resto de la semana
  const template = Array.from({ length: 7 }, (_, i) => (i === 0 ? { run: 'a' } : {}));
  const base = { workouts: [], runs: [], rides: [], swims: [], activities: [], habits: {}, food: {}, body: [], settings: { deportes: ['run'] }, plan: { template, created: '2020-01-01' } };
  const wed = addDays('2026-11-30', 2); // miércoles
  setActivePlan(base);
  const p = missedProposal(base, wed);
  assert.equal(p.from, '2026-11-30', 'la carrera del lunes');
  assert.equal(p.to, wed, 'a hoy, que no hay nada');
  assert.equal(p.toName, 'hoy');
  // Si ya lo descartaste, no insiste
  assert.equal(missedProposal({ ...base, settings: { ...base.settings, ajusteVisto: { '2026-11-30': true } } }, wed), null);
  // Si la hiciste, no hay nada que proponer
  const hecho = { ...base, runs: [{ id: 'r', d: '2026-11-30', km: 5, min: 25 }] };
  assert.equal(missedProposal(hecho, wed), null);
  // Intercambio de días
  assert.deepEqual(swapDays({}, 'a', 'b'), { a: 'b', b: 'a' });
  assert.deepEqual(swapDays({ a: 'b', b: 'a' }, 'a', 'b'), {});
});

test('GPX: distancia, tiempo, desnivel y fecha', async () => {
  const { parseGpx } = await import('../src/lib/gpx.js');
  const gpx = `<?xml version="1.0"?><gpx version="1.1"><trk><name>Rodaje Linares</name><type>running</type><trkseg>
    <trkpt lat="38.0950" lon="-3.6360"><ele>420</ele><time>2026-12-01T08:00:00Z</time></trkpt>
    <trkpt lat="38.1040" lon="-3.6360"><ele>430</ele><time>2026-12-01T08:05:00Z</time></trkpt>
    <trkpt lat="38.1130" lon="-3.6360"><ele>425</ele><time>2026-12-01T08:10:00Z</time></trkpt>
  </trkseg></trk></gpx>`;
  const g = parseGpx(gpx);
  assert.ok(g.km > 1.9 && g.km < 2.1, `unos 2 km (${g.km})`);
  assert.equal(g.min, 10);
  assert.equal(g.desnivel, 10);
  assert.equal(g.d, '2026-12-01');
  assert.equal(g.sport, 'run');
  assert.throws(() => parseGpx('<html></html>'), /no es un GPX/);
});

test('importar Hevy: agrupa por entreno, traduce nombres y no duplica', async () => {
  const { hevyToWorkouts, parseCsv } = await import('../src/lib/hevy.js');
  const csv = `"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"
"Push","1 Dec 2026, 18:00","1 Dec 2026, 19:10","","Bench Press (Barbell)","","","0","warmup","40","10","","",""
"Push","1 Dec 2026, 18:00","1 Dec 2026, 19:10","","Bench Press (Barbell)","","","1","normal","80","8","","",""
"Push","1 Dec 2026, 18:00","1 Dec 2026, 19:10","","Bench Press (Barbell)","","","2","normal","80","7","","",""
"Push","1 Dec 2026, 18:00","1 Dec 2026, 19:10","","Mi ejercicio, raro","","","0","normal","20","12","","",""
"Legs","3 Dec 2026, 10:00","3 Dec 2026, 11:00","Bien","Squat (Barbell)","","","0","normal","100","5","","",""
"Cardio","3 Dec 2026, 12:00","3 Dec 2026, 12:30","","Treadmill","","","0","normal","","","5","1800",""`;
  assert.equal(parseCsv(csv)[4][4], 'Mi ejercicio, raro', 'respeta las comas entre comillas');
  const r = hevyToWorkouts(csv, []);
  assert.equal(r.workouts.length, 2, 'el cardio sin repeticiones no cuenta');
  const push = r.workouts[0];
  assert.equal(push.d, '2026-12-01');
  assert.equal(push.dur, 70 * 60);
  assert.equal(push.ex[0].n, 'Press banca con barra');
  assert.deepEqual(push.ex[0].sets, [{ kg: 80, r: 8 }, { kg: 80, r: 7 }], 'sin el calentamiento');
  assert.deepEqual(r.custom, ['Mi ejercicio, raro']);
  assert.equal(r.workouts[1].ex[0].n, 'Sentadilla con barra');
  // Importar otra vez no duplica
  const again = hevyToWorkouts(csv, r.workouts);
  assert.equal(again.workouts.length, 0);
  assert.equal(again.skipped, 2);
});

test('asistentes: lo que escribes cambia la rutina y la dieta', async () => {
  const { parseRequest, generateTraining } = await import('../src/lib/trainplan.js');
  assert.deepEqual(parseRequest('más pierna y abdomen, sin saltos'), { add: ['squat', 'core'], avoid: ['plyo'], said: ['pierna', 'abdomen', 'sin saltos'] });
  assert.deepEqual(parseRequest('sin pecho').add, [], '«sin» nunca añade');
  const r = generateTraining({ objetivo: 'hipertrofia', dias: 3, minutos: 45, material: ['gym'], lesiones: [], peticion: 'más brazos' });
  assert.ok(r.tips.some((t) => t.includes('brazos')));
  const { applyDietRequest, generateDiet, FOODS } = { ...(await import('../src/lib/dietplan.js')), ...(await import('../src/data/foods.js')) };
  const a = applyDietRequest({ peticion: 'Soy vegetariano, sin lactosa, algo barato. No me gusta el brócoli' });
  assert.equal(a.o.dieta, 'vegetariana');
  assert.deepEqual(a.o.alergias, ['lactosa']);
  assert.equal(a.o.presupuesto, 'bajo');
  assert.equal(a.o.evitar, 'brócoli');
  assert.match(generateDiet({ kcal: 2500, comidas: 4, peticion: 'más proteína' }).note, /más proteína/);
  assert.ok(FOODS.length >= 600 && FOODS.length <= 750, `entre 600 y 750 alimentos (${FOODS.length})`);
  assert.equal(new Set(FOODS.map((f) => f.n.toLowerCase())).size, FOODS.length, 'sin repetidos');
});

test('código de barras: lee EAN-13 y UPC-A en una imagen con ruido, sombra y al revés', async () => {
  const { decodeRow, renderEan13, checksumOk, decodeImage } = await import('../src/lib/barcode.js');
  assert.equal(checksumOk('8410188012092'), true);
  assert.equal(checksumOk('8410188012093'), false);
  // Pseudoaleatorio fijo para que la prueba siempre dé lo mismo
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const code of ['8410188012092', '5449000000996', '0012345678905']) {
    const base = renderEan13(code, 3);
    const n = Math.round(base.length * 1.37); // escala no entera, como en una foto
    const row = Uint8Array.from({ length: n }, (_, i) => Math.max(0, Math.min(255, base[Math.floor((i * base.length) / n)] + (rnd() - 0.5) * 60 + i * 0.08)));
    assert.equal(decodeRow(row), code);
    assert.equal(decodeRow(Uint8Array.from([...row].reverse())), code, 'también boca abajo');
  }
  // Imagen completa (RGBA): el código ocupa las líneas centrales
  const line = renderEan13('8480000123459', 3);
  const w = line.length;
  const h = 40;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) data.set([line[x], line[x], line[x], 255], (y * w + x) * 4);
  assert.equal(decodeImage({ width: w, height: h, data }), '8480000123459');
  assert.equal(decodeRow(Uint8Array.from({ length: 300 }, () => 200)), null, 'sin código no inventa nada');
});

test('Open Food Facts: producto → alimento por 100 g', async () => {
  const { offToFood } = await import('../src/lib/openfood.js');
  const f = offToFood({ product_name: 'Yogur natural', brands: 'Hacendado,Mercadona', quantity: '4 x 125 g', serving_quantity: 125, nutriments: { 'energy-kcal_100g': 61.3, proteins_100g: 3.6, carbohydrates_100g: 4.8, fat_100g: 3.1 } }, '8480000123459');
  assert.deepEqual(f, { n: 'Yogur natural (Hacendado)', k: 61, p: 3.6, c: 4.8, f: 3.1, g: 125, ean: '8480000123459' });
  assert.equal(offToFood({ product_name: 'Agua', quantity: '1,5 l', nutriments: { energy_100g: 0 } }, '1').n, 'Agua (ml)');
  assert.equal(offToFood({ product_name: 'Sin datos', nutriments: {} }, '1'), null);
});
