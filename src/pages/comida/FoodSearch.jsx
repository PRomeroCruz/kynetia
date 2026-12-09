import { useCallback, useState } from 'react';
import { api } from '../../lib/api.js';
import BarcodeScanner from '../../components/BarcodeScanner.jsx';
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
export function searchFoods(list, query) {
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
  const { state, setState, updateSettings, notify } = useStore();
  const [scan, setScan] = useState(false);
  const favs = state.settings?.favFoods || [];
  const isFav = (n) => favs.includes(n);
  const toggleFav = (n) => {
    updateSettings({ favFoods: isFav(n) ? favs.filter((x) => x !== n) : [n, ...favs].slice(0, 24) });
    notify(isFav(n) ? 'Quitado de favoritos' : 'Añadido a favoritos');
  };
  const favFoods = favs.map((n) => findFood(state, n)).filter(Boolean);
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

  /* Código de barras → Open Food Facts → alimento propio listo para apuntar */
  const onCode = useCallback(
    async (code) => {
      setScan(false);
      const known = state.customFoods.find((x) => x.ean === code);
      if (known) return pick(known);
      notify('Buscando el producto…');
      try {
        const r = await api(`/food/barcode/${code}`);
        if (r.found) {
          setState((s) => ({ ...s, customFoods: [r.food, ...s.customFoods.filter((x) => x.ean !== code && x.n !== r.food.n)] }));
          pick(r.food);
          notify(`Encontrado: ${r.food.n}`);
        } else {
          setCustom({ ...EMPTY_CUSTOM, n: `Producto ${code}`, ean: code });
          setCustomOpen(true);
          notify(r.partial ? 'Está, pero sin valores nutricionales: cópialos de la etiqueta' : 'No está en la base de datos: copia los valores de la etiqueta');
        }
      } catch (err) {
        notify(err.message || 'No se ha podido buscar el producto');
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.customFoods]
  );

  function createFood(e) {
    e.preventDefault();
    const n = custom.n.trim();
    if (!n) return notify('Ponle un nombre');
    const food = { n, k: toNum(custom.k) || 0, p: toNum(custom.p) || 0, c: toNum(custom.c) || 0, f: toNum(custom.f) || 0, g: toNum(custom.g) || 100, ...(custom.ean ? { ean: custom.ean } : {}) };
    setState((s) => ({ ...s, customFoods: [food, ...s.customFoods.filter((x) => x.n !== n)] }));
    setCustom(EMPTY_CUSTOM);
    setCustomOpen(false);
    pick(food);
    notify('Alimento creado');
  }

  return (
    <>
      {favFoods.length > 0 && (
        <>
          <p className="eyebrow food-chips-label">Favoritos</p>
          <div className="chips fav-chips">
            {favFoods.map((f) => (
              <button key={f.n} type="button" onClick={() => onAdd({ n: f.n, g: f.g || 100, ...portion(f, f.g || 100) })}>
                {f.n} · {f.g || 100} {unitOf(f.n)}
              </button>
            ))}
          </div>
        </>
      )}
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
          <p className="mute small">Recientes: un toque y se añaden con la misma cantidad. Marca con ★ lo que comes siempre.</p>
        </>
      )}

      <div className="food-search-row">
        <input type="search" placeholder="Busca: pollo, avena, arroz…" aria-label="Buscar alimento" value={query} onChange={(e) => { setQuery(e.target.value); setPicked(null); }} />
        <button type="button" className="btn scan-btn" onClick={() => setScan(true)} aria-label="Escanear código de barras">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10 8v8M13 8v8M17 8v8" />
          </svg>
          <span>Escanear</span>
        </button>
      </div>
      {scan && <BarcodeScanner onCode={onCode} onClose={() => setScan(false)} />}
      {results.length > 0 && (
        <div className="results">
          {results.map((f) => (
            <button key={f.n} type="button" onClick={() => pick(f)}>
              <span>
                {isFav(f.n) && <i className="fav-star" aria-label="favorito">★ </i>}
                {f.n}
              </span>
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
          <div className="full row between picked-head">
            <span>
            <b>{picked.n}</b>{' '}
            <span className="mute small">
              {picked.k} kcal · P {picked.p.toLocaleString('es-ES')} · H {picked.c.toLocaleString('es-ES')} · G {picked.f.toLocaleString('es-ES')} por 100 {unitOf(picked.n)}
            </span>
            </span>
            <button type="button" className={`fav-btn ${isFav(picked.n) ? 'on' : ''}`} aria-pressed={isFav(picked.n)} aria-label={isFav(picked.n) ? 'Quitar de favoritos' : 'Añadir a favoritos'} onClick={() => toggleFav(picked.n)}>
              ★
            </button>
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
