import { FOODS } from '../data/foods.js';
import { portion, sum } from './nutrition.js';

/* =========================================================
   Asistente de dieta: arma un día de comidas con tus calorías,
   el número de comidas, a qué das prioridad (hidratos, proteína…),
   tu tipo de alimentación, el tiempo para cocinar, el presupuesto
   y tus alergias. Funciona con reglas (sin conexión a ninguna IA):
   elige platos que encajan y ajusta los gramos a tus calorías.
   ========================================================= */

// Etiquetas: dieta (vegan, veg, fish, meat, pork) y alérgenos (lactosa, gluten, frutos, huevo, pescado, marisco, soja)
// t = minutos de cocina · $ = coste 1-3
const C = (n, items, tags, t, cost) => ({ n, items, tags, t, cost });

const BREAKFASTS = [
  C('Tostadas con tomate, aceite y jamón', [['Pan', 80], ['Tomate', 60], ['Aceite de oliva', 8], ['Jamón serrano', 40]], ['meat', 'pork', 'gluten'], 5, 2),
  C('Tostadas con pavo y queso fresco', [['Pan integral', 80], ['Pechuga de pavo', 60], ['Queso fresco', 60]], ['meat', 'gluten', 'lactosa'], 5, 2),
  C('Avena con leche, plátano y crema de cacahuete', [['Avena', 60], ['Leche semidesnatada (ml)', 250], ['Plátano', 120], ['Crema de cacahuete', 15]], ['veg', 'lactosa', 'gluten', 'frutos'], 5, 1),
  C('Yogur griego con granola y arándanos', [['Yogur griego', 170], ['Granola', 40], ['Arándanos', 80]], ['veg', 'lactosa', 'gluten', 'frutos'], 3, 2),
  C('Tortilla de claras con avena y plátano', [['Claras de huevo', 200], ['Huevo', 60], ['Avena', 40], ['Plátano', 120]], ['veg', 'huevo', 'gluten'], 10, 1),
  C('Skyr con avena, miel y fresas', [['Skyr', 200], ['Avena', 40], ['Miel', 10], ['Fresas', 150]], ['veg', 'lactosa', 'gluten'], 3, 2),
  C('Bebida de soja con avena, plátano y nueces', [['Bebida de soja (ml)', 250], ['Avena', 60], ['Plátano', 120], ['Nueces', 15]], ['vegan', 'soja', 'gluten', 'frutos'], 5, 1),
  C('Tostadas con aguacate y tomate', [['Pan integral', 80], ['Aguacate', 70], ['Tomate', 80], ['Aceite de oliva', 5]], ['vegan', 'gluten'], 5, 2),
  C('Huevos revueltos con pan y naranja', [['Huevo', 120], ['Pan', 60], ['Naranja', 180], ['Aceite de oliva', 5]], ['veg', 'huevo', 'gluten'], 8, 1),
  C('Tortitas de arroz con crema de cacahuete, plátano y zumo', [['Tortitas de arroz', 30], ['Crema de cacahuete', 20], ['Plátano', 120], ['Zumo de naranja (ml)', 200]], ['vegan', 'frutos'], 3, 1)
];

const SNACKS = [
  C('Yogur proteico con manzana', [['Yogur proteico', 200], ['Manzana', 180]], ['veg', 'lactosa'], 1, 1),
  C('Bocadillo pequeño de pavo', [['Pan', 60], ['Pechuga de pavo', 50]], ['meat', 'gluten'], 3, 1),
  C('Plátano y almendras', [['Plátano', 120], ['Almendras', 25]], ['vegan', 'frutos'], 1, 1),
  C('Batido de proteína con plátano', [['Proteína whey', 30], ['Leche semidesnatada (ml)', 250], ['Plátano', 120]], ['veg', 'lactosa'], 2, 2),
  C('Hummus con tortitas de maíz y zanahoria', [['Hummus', 60], ['Tortitas de maíz', 25], ['Zanahoria', 100]], ['vegan'], 3, 1),
  C('Queso batido con miel y nueces', [['Queso fresco batido 0%', 250], ['Miel', 10], ['Nueces', 15]], ['veg', 'lactosa', 'frutos'], 2, 1),
  C('Tostada con atún y tomate', [['Pan integral', 50], ['Atún al natural (lata)', 60], ['Tomate', 50]], ['fish', 'pescado', 'gluten'], 3, 1),
  C('Edamame y mandarina', [['Edamame', 150], ['Mandarina', 120]], ['vegan', 'soja'], 5, 2),
  C('Huevos cocidos y manzana', [['Huevo cocido', 120], ['Manzana', 180]], ['veg', 'huevo'], 10, 1)
];

const MAINS = [
  C('Pollo con arroz y verduras', [['Pechuga de pollo', 160], ['Arroz (crudo)', 80], ['Verdura variada', 200], ['Aceite de oliva', 10]], ['meat'], 20, 1),
  C('Salmón con patata y brócoli', [['Salmón', 150], ['Patata', 250], ['Brócoli', 150], ['Aceite de oliva', 5]], ['fish', 'pescado'], 25, 3),
  C('Ternera con pasta y tomate', [['Ternera magra', 150], ['Pasta (cruda)', 90], ['Tomate frito', 60], ['Aceite de oliva', 5]], ['meat', 'gluten'], 20, 2),
  C('Lentejas con verduras y huevo', [['Lentejas (cocidas)', 250], ['Verdura variada', 150], ['Huevo', 60], ['Aceite de oliva', 10]], ['veg', 'huevo'], 15, 1),
  C('Merluza con quinoa y ensalada', [['Merluza', 200], ['Quinoa (cocida)', 180], ['Ensalada', 150], ['Aceite de oliva', 10]], ['fish', 'pescado'], 20, 2),
  C('Tofu salteado con arroz y verduras', [['Tofu', 200], ['Arroz basmati (crudo)', 80], ['Verdura variada', 200], ['Salsa de soja (ml)', 15], ['Aceite de oliva', 10]], ['vegan', 'soja', 'gluten'], 20, 2),
  C('Garbanzos con espinacas', [['Garbanzos (cocidos)', 250], ['Espinacas', 150], ['Tomate frito', 50], ['Aceite de oliva', 10]], ['vegan'], 15, 1),
  C('Pavo con boniato y judías verdes', [['Pechuga de pavo', 170], ['Boniato', 250], ['Judías verdes', 150], ['Aceite de oliva', 8]], ['meat'], 25, 2),
  C('Lomo con patatas al horno y pimiento', [['Lomo de cerdo', 160], ['Patata', 250], ['Pimiento rojo', 100], ['Aceite de oliva', 10]], ['meat', 'pork'], 30, 1),
  C('Tortilla francesa con pan y ensalada', [['Huevo', 180], ['Pan integral', 70], ['Ensalada', 150], ['Aceite de oliva', 8]], ['veg', 'huevo', 'gluten'], 10, 1),
  C('Atún con pasta integral y tomate', [['Atún al natural (lata)', 120], ['Pasta integral (cruda)', 90], ['Tomate', 150], ['Aceite de oliva', 8]], ['fish', 'pescado', 'gluten'], 15, 1),
  C('Gambas con arroz y verduras', [['Gambas', 180], ['Arroz (crudo)', 80], ['Verdura variada', 150], ['Aceite de oliva', 10]], ['fish', 'marisco'], 20, 3),
  C('Heura con cuscús y verduras', [['Heura / proteína vegetal', 150], ['Cuscús (cocido)', 200], ['Verdura variada', 150], ['Aceite de oliva', 8]], ['vegan', 'soja', 'gluten'], 15, 2),
  C('Ensalada de quinoa con pollo y aguacate', [['Pechuga de pollo', 140], ['Quinoa (cocida)', 180], ['Aguacate', 60], ['Ensalada', 100]], ['meat'], 20, 2),
  C('Alubias rojas con arroz y pimiento', [['Alubias rojas (cocidas)', 220], ['Arroz (crudo)', 60], ['Pimiento rojo', 80], ['Aceite de oliva', 10]], ['vegan'], 15, 1),
  C('Lubina al horno con patata y calabacín', [['Lubina', 220], ['Patata', 250], ['Calabacín', 150], ['Aceite de oliva', 10]], ['fish', 'pescado'], 30, 3),
  C('Pollo al curry con arroz', [['Pechuga de pollo', 170], ['Arroz basmati (crudo)', 80], ['Yogur natural', 60], ['Verdura variada', 150], ['Aceite de oliva', 8]], ['meat', 'lactosa'], 25, 1),
  C('Revuelto de tofu con patata y espinacas', [['Tofu', 200], ['Patata', 200], ['Espinacas', 100], ['Aceite de oliva', 10]], ['vegan', 'soja'], 20, 1)
];

export const DIETS = {
  omnivora: { n: 'Como de todo', ok: () => true },
  sinCerdo: { n: 'Sin cerdo', ok: (t) => !t.includes('pork') },
  pescetariana: { n: 'Pescetariana', ok: (t) => !t.includes('meat') },
  vegetariana: { n: 'Vegetariana', ok: (t) => !t.includes('meat') && !t.includes('fish') },
  vegana: { n: 'Vegana', ok: (t) => t.includes('vegan') }
};

export const ALLERGENS = { lactosa: 'Lactosa', gluten: 'Gluten', frutos: 'Frutos secos', huevo: 'Huevo', pescado: 'Pescado', marisco: 'Marisco', soja: 'Soja' };

/* Reparto de calorías por comida según cuántas hagas */
export const MEAL_SPLITS = {
  3: [['Desayuno', 0.3, 'B'], ['Comida', 0.4, 'M'], ['Cena', 0.3, 'M']],
  4: [['Desayuno', 0.25, 'B'], ['Comida', 0.35, 'M'], ['Merienda', 0.15, 'S'], ['Cena', 0.25, 'M']],
  5: [['Desayuno', 0.22, 'B'], ['Media mañana', 0.1, 'S'], ['Comida', 0.33, 'M'], ['Merienda', 0.13, 'S'], ['Cena', 0.22, 'M']],
  6: [['Desayuno', 0.2, 'B'], ['Media mañana', 0.1, 'S'], ['Comida', 0.3, 'M'], ['Merienda', 0.12, 'S'], ['Cena', 0.2, 'M'], ['Otros', 0.08, 'S']]
};

/* % de las calorías que vienen de proteína, hidratos y grasa */
export const FOCUS = {
  equilibrada: { n: 'Equilibrada', p: 0.25, c: 0.5, f: 0.25 },
  hidratos: { n: 'Más hidratos (rendimiento)', p: 0.2, c: 0.6, f: 0.2 },
  proteina: { n: 'Más proteína (músculo)', p: 0.35, c: 0.4, f: 0.25 },
  bajaGrasa: { n: 'Baja en grasa', p: 0.3, c: 0.55, f: 0.15 }
};

export const TIMES = { rapido: ['Rápido (≤ 15 min)', 15], normal: ['Normal (≤ 30 min)', 30], libre: ['Me gusta cocinar', 99] };
export const BUDGETS = { bajo: ['Económico', 1], medio: ['Normal', 2], alto: ['Sin límite', 3] };

const FOOD_BY_NAME = new Map(FOODS.map((f) => [f.n, f]));
const macrosOfItems = (items) => sum(items.map(([n, g]) => (FOOD_BY_NAME.has(n) ? portion(FOOD_BY_NAME.get(n), g) : { k: 0, p: 0, c: 0, f: 0 })));

/* Números pseudoaleatorios repetibles (misma semilla → mismo menú) */
function rng(seed) {
  let x = seed % 2147483647 || 1;
  return () => {
    x = (x * 48271) % 2147483647;
    return x / 2147483647;
  };
}

/* Peticiones libres para la dieta («sin lactosa», «vegetariana», «más proteína», «barato», «rápido»…) */
const DIET_WORDS = [
  [/sin lactosa|intoleran\w* a la lactosa|no (tomo|puedo) l[aá]cteos|sin l[aá]cteos/, (o) => ({ alergias: [...new Set([...(o.alergias || []), 'lactosa'])] }), 'sin lactosa'],
  [/sin gluten|cel[ií]ac/, (o) => ({ alergias: [...new Set([...(o.alergias || []), 'gluten'])] }), 'sin gluten'],
  [/sin huevo/, (o) => ({ alergias: [...new Set([...(o.alergias || []), 'huevo'])] }), 'sin huevo'],
  [/sin frutos secos|alergi\w* a los frutos secos/, (o) => ({ alergias: [...new Set([...(o.alergias || []), 'frutos'])] }), 'sin frutos secos'],
  [/sin marisco/, (o) => ({ alergias: [...new Set([...(o.alergias || []), 'marisco'])] }), 'sin marisco'],
  [/vegan/, () => ({ dieta: 'vegana' }), 'vegana'],
  [/vegetarian/, (o) => (o.dieta === 'vegana' ? {} : { dieta: 'vegetariana' }), 'vegetariana'],
  [/sin cerdo|no como cerdo|halal/, (o) => (o.dieta && o.dieta !== 'omnivora' ? {} : { dieta: 'sinCerdo' }), 'sin cerdo'],
  [/m[aá]s prote[ií]na|alta en prote[ií]na|ganar m[uú]sculo/, () => ({ enfoque: 'proteina' }), 'más proteína'],
  [/m[aá]s hidratos|carbohidratos|rendimiento/, () => ({ enfoque: 'hidratos' }), 'más hidratos'],
  [/poca grasa|baja en grasa|menos grasa/, () => ({ enfoque: 'bajaGrasa' }), 'baja en grasa'],
  [/r[aá]pid|poco tiempo|sin cocinar|no tengo tiempo/, () => ({ tiempo: 'rapido' }), 'rápida de preparar'],
  [/barat|econ[oó]mic|poco dinero|estudiante/, () => ({ presupuesto: 'bajo' }), 'económica']
];
/* Aplica lo que has escrito sobre las opciones elegidas; devuelve también qué se ha entendido */
export function applyDietRequest(o) {
  const t = String(o.peticion || '').toLowerCase();
  let out = { ...o };
  const said = [];
  if (t.trim()) {
    DIET_WORDS.forEach(([re, fn, label]) => {
      if (re.test(t)) {
        out = { ...out, ...fn(out) };
        said.push(label);
      }
    });
    // «no me gusta el salmón» / «odio las setas» → a la lista de alimentos que no quieres
    const dislike = /(?:no me gusta(?:n)?|odio|no quiero)\s+(?:el |la |los |las )?([a-zñáéíóú ]{3,30})/.exec(t);
    if (dislike) {
      out.evitar = [out.evitar, dislike[1].trim()].filter(Boolean).join(', ');
      said.push(`sin ${dislike[1].trim()}`);
    }
  }
  return { o: out, said };
}

/** Platos que cumplen tus filtros, por tipo (B desayuno, S tentempié, M plato) */
export function candidates(kind, o = {}) {
  const base = kind === 'B' ? BREAKFASTS : kind === 'S' ? SNACKS : MAINS;
  const diet = DIETS[o.dieta] || DIETS.omnivora;
  const maxT = TIMES[o.tiempo]?.[1] ?? 99;
  const maxCost = BUDGETS[o.presupuesto]?.[1] ?? 3;
  const avoid = o.alergias || [];
  // Alimentos que no quieres («salmón, champiñones»): fuera los platos que los llevan
  const norm = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const dislikes = String(o.evitar || '')
    .split(/[,;\n]+/)
    .map((w) => norm(w.trim()))
    .filter((w) => w.length >= 3);
  const disliked = (x) => dislikes.some((w) => norm(x.n).includes(w) || x.items.some(([n]) => norm(n).includes(w)));
  const okBase = base.filter((x) => diet.ok(x.tags) && !avoid.some((a) => x.tags.includes(a)) && !disliked(x));
  const strict = okBase.filter((x) => x.t <= maxT && x.cost <= maxCost);
  return strict.length ? strict : okBase;
}

/* Arma una comida: elige un plato que encaje con el reparto de macros y ajusta los gramos */
function buildMeal([meal, share, kind], o, kcal, focus, used, rand) {
  const list = candidates(kind, o).filter((x) => !used.has(x.n));
  if (!list.length) return { meal, kind, share, n: 'Sin opciones con esos filtros', items: [], k: 0, p: 0, c: 0, f: 0, empty: true };
  // Los que mejor encajan con el reparto de macros, y entre los 3 mejores uno al azar
  const scored = list
    .map((x) => {
      const m = macrosOfItems(x.items);
      const e = m.p * 4 + m.c * 4 + m.f * 9 || 1;
      const d = Math.abs((m.p * 4) / e - focus.p) + Math.abs((m.c * 4) / e - focus.c) + Math.abs((m.f * 9) / e - focus.f);
      return { x, m, d };
    })
    .sort((a, b) => a.d - b.d);
  const pick = scored[Math.floor(rand() * Math.min(3, scored.length))];
  used.add(pick.x.n);
  // Ajusta los gramos a las calorías de esa comida (sin pasarse de raciones raras)
  const f = Math.max(0.6, Math.min(1.9, (kcal * share) / (pick.m.k || 1)));
  const items = pick.x.items.map(([n, g]) => {
    const grams = Math.max(5, Math.round((g * f) / 5) * 5);
    const food = FOOD_BY_NAME.get(n);
    const m = food ? portion(food, grams) : { k: 0, p: 0, c: 0, f: 0 };
    return { n, g: grams, ...Object.fromEntries(Object.entries(m).map(([k, v]) => [k, Math.round(v * 10) / 10])) };
  });
  const tot = sum(items);
  return { meal, kind, share, n: pick.x.n, items, k: Math.round(tot.k), p: Math.round(tot.p), c: Math.round(tot.c), f: Math.round(tot.f), time: pick.x.t };
}

const totalOf = (meals) => sum(meals.map((m) => ({ k: m.k || 0, p: m.p || 0, c: m.c || 0, f: m.f || 0 })));

/**
 * Genera un día de comidas.
 * @param {{kcal:number, comidas:number, enfoque:string, dieta:string, tiempo:string, presupuesto:string, alergias:string[], evitar:string, semilla:number}} o
 */
export function generateDiet(input) {
  const { o, said } = applyDietRequest(input);
  const kcal = Math.max(1200, Math.min(5000, Number(o.kcal) || 2200));
  const split = MEAL_SPLITS[o.comidas] || MEAL_SPLITS[4];
  const focus = FOCUS[o.enfoque] || FOCUS.equilibrada;
  const rand = rng(Number(o.semilla) || 1);
  const used = new Set();
  const meals = split.map((slot) => buildMeal(slot, o, kcal, focus, used, rand));
  const asked = String(input.peticion || '').trim();
  const note = said.length ? `Lo que pediste: ${said.join(', ')}.` : asked ? `Hemos leído «${asked.slice(0, 80)}», pero no sabemos ajustarlo solo: cambia los platos que no te encajen con «Cambiar».` : '';
  return { meals, total: totalOf(meals), target: kcal, missing: meals.filter((m) => m.empty).map((m) => m.meal), note };
}

/* Cambia solo una comida por otra opción distinta */
export function rerollMeal(plan, i, input, seed) {
  const { o } = applyDietRequest(input);
  const kcal = plan.target;
  const focus = FOCUS[o.enfoque] || FOCUS.equilibrada;
  const used = new Set(plan.meals.map((m) => m.n));
  const m = plan.meals[i];
  const next = buildMeal([m.meal, m.share, m.kind], o, kcal, focus, used, rng(seed));
  if (next.empty) return plan;
  const meals = plan.meals.map((x, j) => (j === i ? next : x));
  return { ...plan, meals, total: totalOf(meals) };
}

/* Lista de la compra: lo de un día por el número de días, sumado por alimento y en kg / l si pasa de 1000 */
export function shoppingList(plan, days = 7) {
  const tot = {};
  (plan?.meals || []).forEach((m) => (m.items || []).forEach((x) => (tot[x.n] = (tot[x.n] || 0) + (Number(x.g) || 0) * days)));
  return Object.entries(tot)
    .map(([n, g]) => {
      const ml = /\(ml\)/i.test(n);
      const name = n.replace(' (ml)', '');
      const amount = g >= 1000 ? `${(Math.round(g / 100) / 10).toLocaleString('es-ES')} ${ml ? 'l' : 'kg'}` : `${Math.round(g / 10) * 10} ${ml ? 'ml' : 'g'}`;
      return { n: name, g, amount };
    })
    .sort((a, b) => a.n.localeCompare(b.n, 'es'));
}
