import { useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { RECIPES } from '../../data/foods.js';
import { fitScore, macroLine, macrosOf, scale } from '../../lib/nutrition.js';

export default function Dinners({ remaining, meal, onAdd }) {
  const { state } = useStore();
  const [open, setOpen] = useState(null);

  const scored = RECIPES.map((r, i) => {
    const m = macrosOf(state, r.ing);
    return { r, i, m, fit: fitScore(m, remaining) };
  });
  const showFit = remaining && remaining.k > 150;
  const best = showFit ? [...scored].sort((a, b) => b.fit - a.fit).slice(0, 3) : [];
  const rest = scored.filter((x) => !best.includes(x));

  const card = (x) => (
    <div key={x.i} className={`recipe ${open === x.i ? 'open' : ''}`}>
      <button type="button" className="recipe-head" aria-expanded={open === x.i} onClick={() => setOpen(open === x.i ? null : x.i)}>
        <span className="grow">
          <b>{x.r.n}</b>
          <small className="mute block">
            {macroLine(x.m)} · {x.r.t} min
          </small>
        </span>
        {showFit && (
          <span className="fit" style={{ '--p': x.fit }}>
            {x.fit}%
          </span>
        )}
      </button>
      {open === x.i && (
        <div className="recipe-body">
          <div className="grid-2">
            <div>
              <h4>Ingredientes</h4>
              <ul className="ingredients">
                {x.r.ing.map(([n, g]) => (
                  <li key={n}>
                    <span>{n.replace(' (ml)', '')}</span>
                    <span className="num">
                      {g} {n.includes('(ml)') ? 'ml' : 'g'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4>Pasos</h4>
              <ol className="steps">
                {x.r.st.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>
          </div>
          <div className="row">
            <button type="button" className="btn primary" onClick={() => onAdd({ n: x.r.n, g: null, src: 'recipe', ...x.m })}>
              Añadir a {meal}
            </button>
            <button type="button" className="btn small-btn" onClick={() => onAdd({ n: `${x.r.n} ×1,5`, g: null, src: 'recipe', ...scale(x.m, 1.5) }, x.r.n)}>
              Ración ×1,5
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {best.length > 0 && (
        <div className="suggest-box">
          <h3>¿Qué ceno hoy?</h3>
          <p className="mute small">
            Te faltan <b>{Math.round(remaining.k)} kcal</b> y <b>{Math.max(0, Math.round(remaining.p))} g de proteína</b>. Estas son las que mejor encajan:
          </p>
          {best.map(card)}
        </div>
      )}
      {best.length > 0 && <h3 className="mt">Más cenas</h3>}
      {rest.map(card)}
    </>
  );
}
