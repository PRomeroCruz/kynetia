import { FOODS, DEFAULT_TEMPLATES } from '../data/foods.js';

/* =========================================================
   Cálculos de comida
   ========================================================= */

export const ZERO = { k: 0, p: 0, c: 0, f: 0 };

/* Unidad de un alimento: las bebidas van en ml («Leche entera (ml)»), lo demás en gramos */
export const unitOf = (name = '') => (/\(ml\)/i.test(name) ? 'ml' : 'g');

export const allFoods = (state) => [...state.customFoods, ...FOODS];

export const findFood = (state, name) => allFoods(state).find((f) => f.n === name);

/* Macros de una cantidad de un alimento (valores por 100 g) */
export const portion = (food, grams) => ({
  k: (food.k * grams) / 100,
  p: (food.p * grams) / 100,
  c: (food.c * grams) / 100,
  f: (food.f * grams) / 100
});

export const sum = (items) =>
  items.reduce((t, i) => ({ k: t.k + i.k, p: t.p + i.p, c: t.c + i.c, f: t.f + i.f }), { ...ZERO });

export const scale = (m, x) => ({ k: m.k * x, p: m.p * x, c: m.c * x, f: m.f * x });

/* Macros de una lista de ingredientes [nombre, gramos] */
export const macrosOf = (state, ingredients) =>
  sum(
    ingredients.map(([n, g]) => {
      const food = findFood(state, n);
      return food ? portion(food, g) : ZERO;
    })
  );

export const dayFood = (state, d) => state.food[d] || [];
/* Lo comido de verdad: lo «previsto» por el asistente no cuenta hasta que lo marcas */
export const eaten = (items = []) => items.filter((i) => !i.planned);
export const dayTotal = (state, d) => sum(eaten(dayFood(state, d)));

export const templatesOf = (state) => state.templates || DEFAULT_TEMPLATES;

/* Macros de una comida guardada: ingredientes [nombre, g] o elementos ya calculados */
export const templateMacros = (state, t) =>
  sum(t.items.map((it) => (Array.isArray(it) ? (findFood(state, it[0]) ? portion(findFood(state, it[0]), it[1]) : ZERO) : it)));

export const templateText = (t) =>
  t.items
    .map((it) => (Array.isArray(it) ? `${it[1]} ${it[0].includes('(ml)') ? 'ml' : 'g'} ${it[0].replace(' (ml)', '').toLowerCase()}` : it.n))
    .join(', ');

export const macroLine = (m) =>
  `${Math.round(m.k)} kcal · P ${Math.round(m.p)} · H ${Math.round(m.c)} · G ${Math.round(m.f)}`;

/* Comida según la hora del día */
export function currentMeal(hour = new Date().getHours()) {
  if (hour < 11) return 'Desayuno';
  if (hour < 13) return 'Media mañana';
  if (hour < 17) return 'Comida';
  if (hour < 20) return 'Merienda';
  return 'Cena';
}

/* Último peso registrado (o el del perfil) */
export const currentWeight = (state) => {
  const last = [...state.body].filter((b) => b.peso != null).sort((a, b) => (a.d < b.d ? 1 : -1))[0];
  return last?.peso ?? state.settings.peso ?? null;
};

/* Cómo encaja una receta con lo que falta del día (0-100) */
export function fitScore(m, remaining) {
  if (!remaining || remaining.k <= 0) return 0;
  const ek = Math.abs(m.k - remaining.k) / remaining.k;
  const ep = remaining.p > 0 ? Math.abs(m.p - remaining.p) / remaining.p : 0;
  return Math.max(0, 100 - Math.round((ek * 0.6 + ep * 0.4) * 100));
}

/* Alimentos usados en los últimos días (para añadirlos de un toque) */
export function recentFoods(state, today, addDays) {
  const seen = new Set();
  const out = [];
  for (let i = 0; i < 14 && out.length < 8; i += 1) {
    [...dayFood(state, addDays(today, -i))].reverse().forEach((x) => {
      if (x.g && !x.src && !seen.has(x.n)) {
        seen.add(x.n);
        out.push(x);
      }
    });
  }
  return out.slice(0, 8);
}
