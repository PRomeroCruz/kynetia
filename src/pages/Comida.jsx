import { useState } from 'react';
import Ring from '../components/Ring.jsx';
import Meter from '../components/Meter.jsx';
import MyMeals from './comida/MyMeals.jsx';
import HomePlates from './comida/HomePlates.jsx';
import Dinners from './comida/Dinners.jsx';
import FoodSearch from './comida/FoodSearch.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { MEALS } from '../data/foods.js';
import { addDays, formatLong, formatShort, today } from '../lib/dates.js';
import { currentMeal, dayFood, dayTotal, macroLine, sum, templatesOf } from '../lib/nutrition.js';
import { targets } from '../lib/metabolism.js';
import { uid } from '../lib/id.js';

const TOOLS = [
  ['mine', 'Mis comidas'],
  ['home', 'Plato de casa'],
  ['dinner', 'Cenas'],
  ['search', 'Buscar']
];

export default function Comida() {
  const { state, setState, addFood, removeFood, notify } = useStore();
  const [d, setD] = useState(today());
  const [tool, setTool] = useState('mine');
  const [meal, setMeal] = useState(currentMeal());

  const t = targets(state);
  const total = dayTotal(state, d);
  const items = dayFood(state, d);
  const remaining = t ? { k: t.k - total.k, p: t.p - total.p, c: t.c - total.c, f: t.f - total.f } : null;

  /* Añade un elemento al día y comida elegidos */
  const add = (item, label) => {
    addFood(d, { ...item, m: meal });
    notify(`Añadido a ${meal}: ${label || item.n}`);
  };

  function copyPreviousDay() {
    const prev = dayFood(state, addDays(d, -1));
    if (!prev.length) return notify('El día anterior no tiene nada apuntado');
    setState((s) => ({ ...s, food: { ...s.food, [d]: [...(s.food[d] || []), ...prev.map((x) => ({ ...x, id: uid() }))] } }));
    notify('Comidas del día anterior copiadas');
  }

  function saveAsTemplate(m) {
    const list = items.filter((i) => i.m === m);
    const name = `${m} del ${formatShort(d)}`;
    setState((s) => ({
      ...s,
      templates: [...templatesOf(s), { id: uid(), n: name, items: list.map(({ n, k, p, c, f }) => ({ n, k, p, c, f })) }]
    }));
    setTool('mine');
    notify(`Guardada en Mis comidas: ${name}`);
  }

  return (
    <div className="page">
      <div className="grid-2">
        {/* Resumen del día */}
        <section className="card">
          <div className="row between">
            <button type="button" className="btn small-btn" aria-label="Día anterior" onClick={() => setD(addDays(d, -1))}>
              ‹
            </button>
            <h2 className="cap no-margin">{d === today() ? 'Hoy' : formatLong(d)}</h2>
            <button type="button" className="btn small-btn" aria-label="Día siguiente" onClick={() => setD(addDays(d, 1))}>
              ›
            </button>
          </div>
          {t ? (
            <>
              <div className="rings">
                <Ring value={total.k / t.k} size={128}>
                  <b className="ring-num">{Math.round(total.k)}</b>
                  <small>de {t.k} kcal</small>
                </Ring>
                <Ring value={total.p / t.p} size={128}>
                  <b className="ring-num">{Math.round(total.p)}</b>
                  <small>de {t.p} g prot</small>
                </Ring>
              </div>
              <Meter label="Hidratos" value={total.c} target={t.c} />
              <Meter label="Grasa" value={total.f} target={t.f} />
              <p className="remain">
                {remaining.k > 0 ? (
                  <>
                    Te faltan <b>{Math.round(remaining.k)} kcal</b> y <b>{Math.max(0, Math.round(remaining.p))} g</b> de proteína.
                  </>
                ) : (
                  <>Objetivo de calorías cumplido{remaining.p > 0 ? `, pero te faltan ${Math.round(remaining.p)} g de proteína` : ''}.</>
                )}
              </p>
            </>
          ) : (
            <p className="note">Apunta tu peso en Hoy o en Metabolismo y te calculo las calorías y la proteína del día.</p>
          )}
          <button type="button" className="btn small-btn" onClick={copyPreviousDay}>
            Copiar el día anterior
          </button>
        </section>

        {/* Añadir */}
        <section className="card">
          <div className="row between">
            <h2 className="no-margin">Añadir</h2>
            <label className="meal-pick">
              a
              <select value={meal} onChange={(e) => setMeal(e.target.value)} aria-label="Comida del día">
                {MEALS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="tabs tabs-sm" role="tablist" aria-label="Formas de añadir">
            {TOOLS.map(([id, label]) => (
              <button key={id} role="tab" type="button" aria-selected={tool === id} className={tool === id ? 'on' : ''} onClick={() => setTool(id)}>
                {label}
              </button>
            ))}
          </div>
          {tool === 'mine' && <MyMeals meal={meal} d={d} onAdd={add} />}
          {tool === 'home' && <HomePlates onAdd={add} />}
          {tool === 'dinner' && <Dinners remaining={remaining} meal={meal} onAdd={add} />}
          {tool === 'search' && <FoodSearch d={d} meal={meal} onAdd={add} />}
        </section>
      </div>

      {/* Registro */}
      <section className="card">
        <h2>Registro del día</h2>
        {!items.length && <p className="mute">Nada apuntado este día. Empieza por tu batido en «Mis comidas».</p>}
        {MEALS.map((m) => {
          const list = items.filter((i) => i.m === m);
          if (!list.length) return null;
          const s = sum(list);
          return (
            <div key={m} className="meal-block">
              <div className="row between">
                <h3>
                  {m} <span className="mute small">{Math.round(s.k)} kcal · {Math.round(s.p)} g prot</span>
                </h3>
                {(list.length > 1 || !list[0].src) && (
                  <button type="button" className="btn small-btn ghost" onClick={() => saveAsTemplate(m)}>
                    Guardar como comida
                  </button>
                )}
              </div>
              <ul className="history">
                {list.map((i) => (
                  <li key={i.id} className="row between">
                    <span>
                      {i.n} <span className="mute small">{i.g ? `${i.g} g · ` : ''}{macroLine(i)}</span>
                    </span>
                    <button type="button" className="btn small-btn ghost" onClick={() => removeFood(d, i.id)}>
                      Quitar
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>
    </div>
  );
}
