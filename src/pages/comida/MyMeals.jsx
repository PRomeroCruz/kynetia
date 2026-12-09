import { useState } from 'react';
import RecipeBuilder from './RecipeBuilder.jsx';
import { useStore } from '../../store/StoreContext.jsx';
import { dayFood, macroLine, templateMacros, templateText, templatesOf } from '../../lib/nutrition.js';

export default function MyMeals({ meal, d, onAdd }) {
  const { state, setState } = useStore();
  const [confirm, setConfirm] = useState(null);
  const [creating, setCreating] = useState(false);
  const list = templatesOf(state);
  const timesToday = (n) => dayFood(state, d).filter((i) => i.src === 'tpl' && i.n === n).length;

  const remove = (id) => setState((s) => ({ ...s, templates: templatesOf(s).filter((t) => t.id !== id) }));

  return (
    <>
      <p className="mute small">
        Tus comidas de siempre. Un toque y se añaden a <b>{meal}</b>.
      </p>
      <div className="templates">
        {list.map((t) => {
          const m = templateMacros(state, t);
          const count = timesToday(t.n);
          return (
            <div key={t.id} className="template">
              <div className="grow">
                <div className="row">
                  <b>{t.n}</b>
                  {t.recipe && <span className="pill">{t.raciones > 1 ? `Receta · 1 de ${t.raciones}` : 'Receta'}</span>}
                  {count > 0 && <span className="pill ok">×{count} hoy</span>}
                </div>
                <small className="mute block">{templateText(t)}</small>
                <small className="accent block">{macroLine(m)}</small>
              </div>
              <div className="col-btns">
                <button type="button" className="btn primary small-btn" onClick={() => onAdd({ n: t.n, g: null, src: 'tpl', ...m })}>
                  Añadir
                </button>
                <button
                  type="button"
                  className={`btn small-btn ${confirm === t.id ? 'danger' : 'ghost'}`}
                  onClick={() => (confirm === t.id ? remove(t.id) : setConfirm(t.id))}
                >
                  {confirm === t.id ? '¿Borrar?' : 'Borrar'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <details className="disclosure recipe-new" open={creating} onToggle={(e) => setCreating(e.currentTarget.open)}>
        <summary>Crear una receta propia</summary>
        <p className="mute small">Junta los ingredientes con sus gramos y di cuántas raciones salen. Se guarda una ración, lista para apuntar de un toque.</p>
        {creating && <RecipeBuilder onDone={() => setCreating(false)} />}
      </details>
      <p className="mute small">También puedes apuntar los alimentos de una comida y pulsar «Guardar como comida» en el registro.</p>
    </>
  );
}
