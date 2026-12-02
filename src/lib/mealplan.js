import { FOODS } from '../data/foods.js';

/* =========================================================
   Guía de comidas
   Reparte tus calorías y tu proteína del día en 5 comidas y
   propone platos reales con los gramos ya calculados.
   Cada comida tiene varias opciones que van rotando por día.
   Papel de cada alimento: p = fuente de proteína (se ajusta),
   c = hidratos (se ajusta), fijo = cantidad fija.
   ========================================================= */

export const SHARE = { Desayuno: 0.25, 'Media mañana': 0.1, Comida: 0.3, Merienda: 0.12, Cena: 0.23 };
export const GUIDE_MEALS = Object.keys(SHARE);

const OPTIONS = {
  Desayuno: [
    ['Avena con leche, proteína y plátano', [['Avena', 'c'], ['Leche semidesnatada (ml)', 250], ['Proteína whey', 'p'], ['Plátano', 100]]],
    ['Tostadas con huevos y aguacate', [['Pan integral', 'c'], ['Claras de huevo', 'p'], ['Huevo', 60], ['Aguacate', 40], ['Tomate', 80]]],
    ['Bol de queso batido con muesli y frutos rojos', [['Queso fresco batido 0%', 'p'], ['Muesli', 'c'], ['Arándanos', 80], ['Nueces', 10]]],
    ['Tostadas con jamón y tomate + café con leche', [['Pan', 'c'], ['Jamón serrano', 'p'], ['Tomate', 80], ['Aceite de oliva', 5], ['Café con leche (ml)', 200]]]
  ],
  'Media mañana': [
    ['Yogur proteico con fruta y almendras', [['Yogur proteico', 'p'], ['Manzana', 'c'], ['Almendras', 10]]],
    ['Bocadillo de pavo', [['Pan integral', 'c'], ['Pavo en lonchas', 'p'], ['Tomate', 40]]],
    ['Skyr con plátano', [['Skyr', 'p'], ['Plátano', 'c']]]
  ],
  Comida: [
    ['Pollo con arroz y verduras', [['Pechuga de pollo', 'p'], ['Arroz (cocido)', 'c'], ['Verdura variada', 200], ['Aceite de oliva', 10]]],
    ['Pasta con ternera y tomate', [['Ternera magra', 'p'], ['Pasta (cocida)', 'c'], ['Tomate frito', 60], ['Aceite de oliva', 5]]],
    ['Lentejas con lomo y ensalada', [['Lomo de cerdo', 'p'], ['Lentejas (cocidas)', 'c'], ['Ensalada', 150], ['Aceite de oliva', 10]]],
    ['Salmón con patata y brócoli', [['Salmón', 'p'], ['Patata', 'c'], ['Brócoli', 200]]],
    ['Arroz con pavo y pimientos', [['Pechuga de pavo', 'p'], ['Arroz (cocido)', 'c'], ['Pimiento rojo', 100], ['Cebolla', 50], ['Aceite de oliva', 10]]]
  ],
  Merienda: [
    ['Tostada con jamón', [['Pan integral', 'c'], ['Jamón serrano', 'p'], ['Tomate', 40]]],
    ['Queso batido con tortitas y crema de cacahuete', [['Queso fresco batido 0%', 'p'], ['Tortitas de arroz', 'c'], ['Crema de cacahuete', 10]]],
    ['Batido de proteína con plátano', [['Proteína whey', 'p'], ['Plátano', 'c'], ['Leche semidesnatada (ml)', 200]]]
  ],
  Cena: [
    ['Merluza con boniato y ensalada', [['Merluza', 'p'], ['Boniato', 'c'], ['Ensalada', 150], ['Aceite de oliva', 10]]],
    ['Tortilla con pavo, pan y verduras', [['Huevo', 120], ['Pavo en lonchas', 'p'], ['Pan integral', 'c'], ['Verdura variada', 200], ['Aceite de oliva', 5]]],
    ['Wraps de pollo con queso fresco', [['Pechuga de pollo', 'p'], ['Tortilla de trigo (wrap)', 'c'], ['Queso fresco', 40], ['Lechuga', 50], ['Tomate', 60]]],
    ['Atún con patata y judías verdes', [['Atún al natural (lata)', 'p'], ['Patata', 'c'], ['Judías verdes', 200], ['Aceite de oliva', 10]]]
  ]
};

const byName = new Map(FOODS.map((f) => [f.n, f]));
const per = (food, key) => food[key] / 100;
const round5 = (g) => Math.max(5, Math.round(g / 5) * 5);

/* Opción del día (rota sola cada día; `shift` la cambia a mano) */
const dayIndex = (d) => Math.floor(new Date(`${d}T12:00`).getTime() / 86400000);

/**
 * Plan de comidas de un día.
 * @returns [{ meal, name, kcal, p, c, f, items: [{ n, g, k, p, c, f }], option, options }]
 */
export function mealPlan(t, objetivo, d, shift = {}) {
  if (!t) return [];
  const veg = objetivo === 'definir' ? 1.3 : 1;
  return GUIDE_MEALS.map((meal) => {
    const opts = OPTIONS[meal];
    const option = (((dayIndex(d) + (shift[meal] || 0)) % opts.length) + opts.length) % opts.length;
    const [name, parts] = opts[option];
    const goalK = t.k * SHARE[meal];
    const goalP = t.p * SHARE[meal];

    const fixed = parts.filter(([, r]) => typeof r === 'number').map(([n, g]) => ({ food: byName.get(n), g: /Verdura|Ensalada|Brócoli|Judías|Lechuga/.test(n) ? g * veg : g }));
    const pSrc = parts.find(([, r]) => r === 'p');
    const cSrc = parts.find(([, r]) => r === 'c');
    const sumOf = (list, key) => list.reduce((a, x) => a + (x.food ? per(x.food, key) * x.g : 0), 0);

    // Se ajustan proteína e hidratos a la vez (el pan o las lentejas también tienen proteína)
    const pFood = pSrc && byName.get(pSrc[0]);
    const cFood = cSrc && byName.get(cSrc[0]);
    let pg = pFood ? pFood.g : 0;
    let cg = cFood ? cFood.g : 0;
    for (let k = 0; k < 6; k += 1) {
      const base = [...fixed, ...(cFood ? [{ food: cFood, g: cg }] : [])];
      if (pFood) {
        const need = Math.max(0, goalP - sumOf(base, 'p'));
        pg = Math.min(pFood.g * 2.5, Math.max(pFood.g * 0.4, need / per(pFood, 'p')));
      }
      if (cFood) {
        const rest = [...fixed, ...(pFood ? [{ food: pFood, g: pg }] : [])];
        const need = Math.max(0, goalK - sumOf(rest, 'k'));
        cg = Math.min(cFood.g * 2.5, Math.max(cFood.g * 0.3, need / per(cFood, 'k')));
      }
    }
    const items = [...fixed, ...(pFood ? [{ food: pFood, g: pg }] : []), ...(cFood ? [{ food: cFood, g: cg }] : [])];
    const list = items
      .filter((x) => x.food)
      .map(({ food, g }) => {
        const gg = round5(g);
        return { n: food.n, g: gg, k: per(food, 'k') * gg, p: per(food, 'p') * gg, c: per(food, 'c') * gg, f: per(food, 'f') * gg };
      });
    // En el orden de la receta
    list.sort((a, b) => parts.findIndex(([n]) => n === a.n) - parts.findIndex(([n]) => n === b.n));
    const tot = (key) => list.reduce((a, x) => a + x[key], 0);
    return { meal, name, kcal: tot('k'), p: tot('p'), c: tot('c'), f: tot('f'), items: list, option, options: opts.length };
  });
}

/* Consejos según el objetivo */
export const GUIDE_TIPS = {
  definir: ['Llena medio plato de verdura: sacia mucho con pocas calorías.', 'La proteína en cada comida te ayuda a no perder músculo.', 'Agua o bebidas sin azúcar; el alcohol frena la pérdida de grasa.'],
  mantener: ['Mantén horarios parecidos cada día.', 'Reparte la proteína en 4-5 tomas.', 'Si el peso sube o baja más de 1 kg en 2 semanas, ajusta las raciones de hidratos.'],
  volumen: ['Si no llegas a las calorías, añade un batido con leche, avena y crema de cacahuete.', 'Los hidratos alrededor del entreno te dan energía y ayudan a recuperar.', 'Sube de peso poco a poco: 0,25-0,5 kg por semana.']
};
