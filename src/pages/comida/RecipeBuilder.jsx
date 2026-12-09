import { useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { allFoods, findFood, macroLine, portion, sum, templatesOf, unitOf } from '../../lib/nutrition.js';
import { uid } from '../../lib/id.js';
import { toNum } from '../../lib/training.js';
import { searchFoods } from './FoodSearch.jsx';

/**
 * Receta propia: juntas varios alimentos con sus gramos («mi tortilla de avena»)
 * y se guarda en «Mis comidas» ya dividida en raciones: luego se apunta de un toque.
 */
export default function RecipeBuilder({ onDone }) {
  const { state, setState, notify } = useStore();
  const [name, setName] = useState('');
  const [portions, setPortions] = useState('1');
  const [items, setItems] = useState([]); // [{ n, g }]
  const [q, setQ] = useState('');
  const results = q.trim() ? searchFoods(allFoods(state), q.trim()).slice(0, 6) : [];
  const raciones = Math.max(1, Math.min(20, Math.round(toNum(portions) || 1)));

  const total = sum(items.map((x) => (findFood(state, x.n) ? portion(findFood(state, x.n), toNum(x.g) || 0) : { k: 0, p: 0, c: 0, f: 0 })));
  const per = { k: total.k / raciones, p: total.p / raciones, c: total.c / raciones, f: total.f / raciones };

  function save(e) {
    e.preventDefault();
    const n = name.trim();
    if (!n) return notify('Ponle un nombre a la receta');
    const ok = items.filter((x) => toNum(x.g) > 0);
    if (!ok.length) return notify('Añade al menos un ingrediente con sus gramos');
    // Se guarda una ración: los gramos de cada ingrediente divididos entre las raciones
    const tpl = { id: uid(), n, items: ok.map((x) => [x.n, Math.round((toNum(x.g) / raciones) * 10) / 10]), recipe: true, raciones };
    setState((s) => ({ ...s, templates: [tpl, ...templatesOf(s).filter((t) => t.n !== n)] }));
    notify(`Receta guardada: ${n}${raciones > 1 ? ` (1 de ${raciones} raciones)` : ''}`);
    onDone?.();
  }

  return (
    <form className="recipe-builder" onSubmit={save}>
      <div className="form-grid">
        <label className="full">
          Nombre de la receta
          <input value={name} maxLength={60} placeholder="Por ejemplo: tortitas de avena y claras" onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Raciones que salen
          <input inputMode="numeric" value={portions} onChange={(e) => setPortions(e.target.value.replace(/\D/g, ''))} />
        </label>
      </div>
      <label className="recipe-search">
        Añadir ingrediente
        <input type="search" value={q} placeholder="Busca: avena, claras, plátano…" onChange={(e) => setQ(e.target.value)} />
      </label>
      {results.length > 0 && (
        <div className="results">
          {results.map((f) => (
            <button
              key={f.n}
              type="button"
              onClick={() => {
                setItems((xs) => (xs.some((x) => x.n === f.n) ? xs : [...xs, { n: f.n, g: String(f.g || 100) }]));
                setQ('');
              }}
            >
              <span>{f.n}</span>
              <span className="mute small">{f.k} kcal / 100 {unitOf(f.n)}</span>
            </button>
          ))}
        </div>
      )}
      {items.length > 0 && (
        <ul className="recipe-items">
          {items.map((x, i) => (
            <li key={x.n}>
              <span className="grow">{x.n.replace(' (ml)', '')}</span>
              <input inputMode="decimal" aria-label={`Cantidad de ${x.n}`} value={x.g} onChange={(e) => setItems((xs) => xs.map((y, j) => (j === i ? { ...y, g: e.target.value } : y)))} />
              <small className="mute">{unitOf(x.n)}</small>
              <button type="button" className="icon-btn" aria-label={`Quitar ${x.n}`} onClick={() => setItems((xs) => xs.filter((_, j) => j !== i))}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 && (
        <p className="accent small no-margin">
          {raciones > 1 ? `Cada ración: ${macroLine(per)} · Total: ${Math.round(total.k)} kcal` : `Total: ${macroLine(total)}`}
        </p>
      )}
      <button className="btn primary">Guardar receta</button>
    </form>
  );
}
