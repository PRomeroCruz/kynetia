import { useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { addDays, today } from '../../lib/dates.js';
import { allFoods, findFood, portion, recentFoods, unitOf } from '../../lib/nutrition.js';
import { toNum } from '../../lib/training.js';

const EMPTY_CUSTOM = { n: '', k: '', p: '', c: '', f: '', g: '100' };

/* Para buscar sin importar tildes, mayúsculas ni espacios: «colacao» encuentra «Cola Cao» */
/* Otros nombres con los que se busca un alimento */
const ALIASES = {
  'Cola Cao (polvo)': 'colacao cacao chocolate desayuno',
  'Nesquik (polvo)': 'cacao chocolate',
  'Cacao puro en polvo': 'chocolate valor',
  'Proteína whey': 'proteina batido polvo',
  'Pechuga de pollo': 'pollo',
  'Copos de maíz': 'cereales cornflakes',
  'Refresco de cola (ml)': 'cocacola coca cola',
  'Batido de chocolate (ml)': 'cacaolat colacao batido',
  Nocilla: 'crema cacao chocolate untar',
  Nutella: 'crema cacao chocolate untar',
  'Refresco cero (ml)': 'cocacola zero coca cola light',
  'Proteína vegana': 'proteina batido polvo',
  'Emperador / pez espada': 'pez espada emperador',
  'Palitos de cangrejo (surimi)': 'surimi cangrejo',
  'Heura / proteína vegetal': 'heura vegetal vegano',
  'Hamburguesa completa (restaurante)': 'burger hamburguesa mcdonalds burger king',
  'Big Mac': 'mcdonalds burger',
  'Kebab (pan de pita)': 'doner kebap',
  'Gainer / ganador de peso': 'gainer volumen',
  'Jamón cocido': 'york jamon dulce',
  'Queso crema (tipo Philadelphia)': 'philadelphia untar'
};

/* Cada palabra buscada tiene que aparecer (sin plurales: «pimientos» encuentra «pimiento») */
const stem = (w) => (w.length > 4 && w.endsWith('es') ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w);
const words = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map(stem);
function searchFoods(list, query) {
  const qw = words(query);
  const qn = norm(query);
  if (!qw.length) return [];
  return list
    .map((f) => {
      const hay = `${norm(f.n)} ${norm(ALIASES[f.n] || '')}`;
      const fw = words(`${f.n} ${ALIASES[f.n] || ''}`);
      const ok = hay.includes(qn) || qw.every((w) => fw.some((x) => x.startsWith(w) || x.includes(w)));
      if (!ok) return null;
      const score = norm(f.n).startsWith(qn) ? 0 : fw[0]?.startsWith(qw[0]) ? 1 : 2;
      return { f, score };
    })
    .filter(Boolean)
    .sort((a, b) => a.score - b.score || a.f.n.length - b.f.n.length)
    .map((x) => x.f);
}

const norm = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');

export default function FoodSearch({ meal, onAdd }) {
  const { state, setState, notify } = useStore();
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState(null);
  const [grams, setGrams] = useState('');
  const [custom, setCustom] = useState(EMPTY_CUSTOM);
  const [customOpen, setCustomOpen] = useState(false);

  const q = query.trim().toLowerCase();
  const nq = norm(q);
  const results = nq ? searchFoods(allFoods(state), q).slice(0, 12) : [];
  const recents = recentFoods(state, today(), addDays);

  const pick = (food) => {
    setPicked(food);
    setGrams(String(food.g || 100));
    setQuery('');
  };

  function addPicked(e) {
    e.preventDefault();
    const g = toNum(grams);
    if (!g || g <= 0) return notify('Pon los gramos');
    onAdd({ n: picked.n, g, ...portion(picked, g) });
    setPicked(null);
  }

  function createFood(e) {
    e.preventDefault();
    const n = custom.n.trim();
    if (!n) return notify('Ponle un nombre');
    const food = { n, k: toNum(custom.k) || 0, p: toNum(custom.p) || 0, c: toNum(custom.c) || 0, f: toNum(custom.f) || 0, g: toNum(custom.g) || 100 };
    setState((s) => ({ ...s, customFoods: [food, ...s.customFoods.filter((x) => x.n !== n)] }));
    setCustom(EMPTY_CUSTOM);
    setCustomOpen(false);
    pick(food);
    notify('Alimento creado');
  }

  return (
    <>
      {recents.length > 0 && (
        <>
          <div className="chips">
            {recents.map((x) => (
              <button
                key={x.n}
                type="button"
                onClick={() => {
                  const food = findFood(state, x.n);
                  if (food) onAdd({ n: food.n, g: x.g, ...portion(food, x.g) });
                }}
              >
                {x.n} · {x.g} {unitOf(x.n)}
              </button>
            ))}
          </div>
          <p className="mute small">Recientes: un toque y se añaden con la misma cantidad.</p>
        </>
      )}

      <input type="search" placeholder="Busca: pollo, avena, arroz…" aria-label="Buscar alimento" value={query} onChange={(e) => { setQuery(e.target.value); setPicked(null); }} />
      {results.length > 0 && (
        <div className="results">
          {results.map((f) => (
            <button key={f.n} type="button" onClick={() => pick(f)}>
              <span>{f.n}</span>
              <span className="mute small">
                {f.k} kcal · {f.p.toLocaleString('es-ES')} g prot / 100 g
              </span>
            </button>
          ))}
        </div>
      )}
      {q && !results.length && (
        <div className="not-found">
          <span className="mute small">No tengo «{query.trim()}».</span>
          <button
            type="button"
            className="btn small-btn primary"
            onClick={() => {
              setCustom({ ...EMPTY_CUSTOM, n: query.trim().slice(0, 60) });
              setCustomOpen(true);
              setQuery('');
            }}
          >
            Crear «{query.trim().slice(0, 24)}»
          </button>
        </div>
      )}

      {picked && (
        <form className="form form-grid picked" onSubmit={addPicked}>
          <div className="full">
            <b>{picked.n}</b>{' '}
            <span className="mute small">
              {picked.k} kcal · P {picked.p.toLocaleString('es-ES')} · H {picked.c.toLocaleString('es-ES')} · G {picked.f.toLocaleString('es-ES')} por 100 {unitOf(picked.n)}
            </span>
          </div>
          <label>
            {unitOf(picked.n) === 'ml' ? 'Mililitros' : 'Gramos'}
            <input inputMode="decimal" value={grams} onChange={(e) => setGrams(e.target.value)} />
          </label>
          <button className="btn primary">Añadir a {meal}</button>
        </form>
      )}

      <details className="disclosure" open={customOpen} onToggle={(e) => setCustomOpen(e.currentTarget.open)}>
        <summary>Alimento propio</summary>
        <p className="mute small">Copia los valores por 100 g de la etiqueta del envase.</p>
        <form className="form form-grid" onSubmit={createFood}>
          <label className="full">
            Nombre
            <input value={custom.n} onChange={(e) => setCustom({ ...custom, n: e.target.value })} maxLength={60} />
          </label>
          {[
            ['k', 'kcal / 100 g'],
            ['p', 'Proteína'],
            ['c', 'Hidratos'],
            ['f', 'Grasa'],
            ['g', 'Ración (g)']
          ].map(([k, label]) => (
            <label key={k}>
              {label}
              <input inputMode="decimal" value={custom[k]} onChange={(e) => setCustom({ ...custom, [k]: e.target.value })} />
            </label>
          ))}
          <button className="btn full">Crear alimento</button>
        </form>
      </details>
    </>
  );
}
