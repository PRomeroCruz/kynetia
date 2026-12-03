import CountUp from '../components/CountUp.jsx';
import { useRef, useState } from 'react';
import Icon from '../components/Icon.jsx';
import Ring from '../components/Ring.jsx';
import Meter from '../components/Meter.jsx';
import MyMeals from './comida/MyMeals.jsx';
import HomePlates from './comida/HomePlates.jsx';
import Dinners from './comida/Dinners.jsx';
import FoodSearch from './comida/FoodSearch.jsx';
import DietAssistant from './comida/DietAssistant.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { MEALS } from '../data/foods.js';
import { addDays, formatLong, formatShort, today } from '../lib/dates.js';
import { allFoods, currentMeal, dayFood, dayTotal, eaten, findFood, macroLine, portion, sum, templatesOf, unitOf } from '../lib/nutrition.js';
import { targets } from '../lib/metabolism.js';
import { uid } from '../lib/id.js';
import { toNum } from '../lib/training.js';

const HOURS = { Desayuno: '7-10 h', 'Media mañana': '11-12 h', Comida: '14-15 h', Merienda: '17-18 h', Cena: '21-22 h', Otros: 'Picoteo y extras' };
const fmt = (n) => Math.round(n).toLocaleString('es-ES');

const TOOLS = [
  ['mine', 'Mis comidas', 'estrella'],
  ['home', 'Plato de casa', 'plato'],
  ['dinner', 'Cenas', 'luna'],
  ['search', 'Buscar', 'lupa']
];

export default function Comida() {
  const { state, setState, addFood, removeFood, setWeight, notify } = useStore();
  const [peso, setPeso] = useState('');
  const panel = useRef(null);
  const [d, setD] = useState(() => {
    // Desde Hoy se puede abrir un día pasado para completarlo
    const s = sessionStorage.getItem('kynetia-food-day');
    sessionStorage.removeItem('kynetia-food-day');
    return s && /^\d{4}-\d{2}-\d{2}$/.test(s) && s <= today() ? s : today();
  });
  const [tool, setTool] = useState('mine');
  const [meal, setMeal] = useState(currentMeal());
  // Siempre se abre en tu diario; solo el botón «Ver guía» de Hoy la abre directamente en la guía (una vez)
  const [view, setView] = useState(() => {
    const v = sessionStorage.getItem('kynetia-food-open');
    sessionStorage.removeItem('kynetia-food-open');
    return v === 'asistente' ? 'asistente' : 'diario';
  });
  const changeView = setView;

  const [swap, setSwap] = useState(null);
  const patchFood = (id, patch) => setState((s) => ({ ...s, food: { ...s.food, [d]: (s.food[d] || []).map((x) => (x.id === id ? { ...x, ...patch } : x)) } }));
  const confirmFood = (i) => {
    patchFood(i.id, { planned: false });
    notify(`Apuntado: ${i.n}`);
  };
  // Cambiar un alimento previsto por otro: mismas calorías, con los gramos del nuevo
  const swapFood = (i, name) => {
    const food = findFood(state, name);
    if (!food || !food.k) return;
    const g = Math.max(5, Math.round(((i.k || 100) / food.k) * 100 / 5) * 5);
    const m = portion(food, g);
    patchFood(i.id, { n: food.n, g, k: m.k, p: m.p, c: m.c, f: m.f, planned: false });
    setSwap(null);
    notify(`Cambiado por ${food.n} (${g} ${unitOf(food.n)})`);
  };
  const t = targets(state);
  const total = dayTotal(state, d);
  const items = dayFood(state, d);
  const remaining = t ? { k: t.k - total.k, p: t.p - total.p, c: t.c - total.c, f: t.f - total.f } : null;

  /* Añade un elemento al día y comida elegidos */
  const add = (item, label) => {
    addFood(d, { ...item, m: meal });
    notify(`Añadido a ${meal}: ${label || item.n}`);
  };

  /* Elige la comida y lleva al panel de añadir (en móvil está debajo) */
  function addTo(m) {
    setMeal(m);
    if (window.matchMedia('(max-width: 979px)').matches) panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function saveWeight(e) {
    e.preventDefault();
    const n = toNum(peso);
    if (!n || n < 30 || n > 250) return notify('Pon un peso válido');
    setWeight(today(), Math.round(n * 10) / 10);
    notify('Peso guardado: ya tienes tus objetivos');
  }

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

  const kcalFromMacros = total.p * 4 + total.c * 4 + total.f * 9 || 1;
  const split = [
    ['p', 'Proteína', total.p * 4],
    ['c', 'Hidratos', total.c * 4],
    ['f', 'Grasa', total.f * 9]
  ];
  const isToday = d === today();

  const tabs = (
    <div className="tabs" role="tablist" aria-label="Comida">
      {[
        ['diario', 'Mi diario'],
        ['asistente', 'Asistente de dieta']
      ].map(([id, l]) => (
        <button key={id} role="tab" type="button" aria-selected={view === id} className={view === id ? 'on' : ''} onClick={() => changeView(id)}>
          {l}
        </button>
      ))}
    </div>
  );

  if (view === 'asistente')
    return (
      <div className="page">
        {tabs}
        <DietAssistant
          onSent={(day) => {
            setD(day);
            setView('diario');
          }}
        />
      </div>
    );

  return (
    <div className="page">
      {tabs}
      {/* Resumen del día */}
      <section className="card food-summary">
        <div className="day-nav">
          <button type="button" className="icon-btn" aria-label="Día anterior" onClick={() => setD(addDays(d, -1))}>
            ‹
          </button>
          <div className="day-title">
            <b className="cap">{isToday ? 'Hoy' : formatLong(d)}</b>
            {!isToday && (
              <button type="button" className="link-btn" onClick={() => setD(today())}>
                Volver a hoy
              </button>
            )}
          </div>
          <button type="button" className="icon-btn" aria-label="Día siguiente" onClick={() => setD(addDays(d, 1))}>
            ›
          </button>
          <button type="button" className="btn small-btn copy-btn" onClick={copyPreviousDay}>
            Copiar el día anterior
          </button>
        </div>

        <div className="summary-body">
          {t ? (
            <div className="rings">
              <Ring value={total.k / t.k} size={132}>
                <b className="ring-num">
                  <CountUp value={total.k} />
                </b>
                <small>de {fmt(t.k)} kcal</small>
              </Ring>
              <Ring value={total.p / t.p} size={132}>
                <b className="ring-num">{Math.round(total.p)}</b>
                <small>de {t.p} g prot</small>
              </Ring>
            </div>
          ) : (
            <form className="weight-first" onSubmit={saveWeight}>
              <b>Empieza por tu peso</b>
              <p className="mute small">Con él calculo tus calorías y tu proteína del día.</p>
              <div className="weigh-form">
                <input inputMode="decimal" placeholder="kg" aria-label="Tu peso en kg" value={peso} onChange={(e) => setPeso(e.target.value)} />
                <button className="btn primary">Guardar peso</button>
              </div>
            </form>
          )}

          <div className="summary-side">
            {t ? (
              <p className="remain">
                {remaining.k > 0 ? (
                  <>
                    Te faltan <b>{fmt(remaining.k)} kcal</b> y <b>{Math.max(0, Math.round(remaining.p))} g</b> de proteína.
                  </>
                ) : (
                  <>Calorías cumplidas{remaining.p > 0 ? `, pero te faltan ${Math.round(remaining.p)} g de proteína` : ''}.</>
                )}
              </p>
            ) : (
              <p className="remain">
                Llevas <b>{fmt(total.k)} kcal</b> y <b>{Math.round(total.p)} g</b> de proteína.
              </p>
            )}
            <Meter label="Proteína" value={total.p} target={t?.p} tone="p" />
            <Meter label="Hidratos" value={total.c} target={t?.c} tone="c" />
            <Meter label="Grasa" value={total.f} target={t?.f} tone="f" />
            <div className="macro-split" role="img" aria-label="Reparto de calorías por macronutriente">
              <div className="split-bar">
                {total.k ? split.map(([k, , v]) => <i key={k} className={`m-${k}`} style={{ flexGrow: v }} />) : <i className="m-empty" style={{ flexGrow: 1 }} />}
              </div>
              <div className="split-legend">
                {split.map(([k, l, v]) => (
                  <span key={k}>
                    <i className={`m-${k}`} /> {l} {total.k ? Math.round((v / kcalFromMacros) * 100) : 0} %
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="food-layout">
        {/* Diario por comidas */}
        <section className="card diary">
          <h2>Diario</h2>
          {items.some((i) => i.planned) && (
            <p className="note small">
              Tienes {items.filter((i) => i.planned).length} alimentos previstos por el asistente. Márcalos con ✓ cuando te los comas (o «Cambiar» si comiste otra cosa): solo cuentan los que marcas.
            </p>
          )}
          <datalist id="swap-foods">
            {allFoods(state).map((f) => (
              <option key={f.n} value={f.n} />
            ))}
          </datalist>
          {MEALS.map((m) => {
            const list = items.filter((i) => i.m === m);
            const s = sum(eaten(list));
            return (
              <div key={m} className={`meal-slot ${meal === m ? 'active' : ''} ${list.length ? '' : 'empty'}`}>
                <div className="meal-slot-head">
                  <div className="grow">
                    <b>{m}</b>
                    <small className="mute">{list.length ? `${fmt(s.k)} kcal · ${Math.round(s.p)} g prot` : HOURS[m]}</small>
                  </div>
                  {(list.length > 1 || (list.length === 1 && !list[0].src)) && (
                    <button type="button" className="btn ghost small-btn" onClick={() => saveAsTemplate(m)}>
                      Guardar
                    </button>
                  )}
                  <button type="button" className="add-chip" onClick={() => addTo(m)} aria-label={`Añadir a ${m}`}>
                    +
                  </button>
                </div>
                {list.length > 0 && (
                  <ul className="meal-items">
                    {list.map((i) => (
                      <li key={i.id} className={i.planned ? 'planned' : ''}>
                        <span className="grow">
                          {i.n}
                          <small className="mute block">
                            {i.planned ? 'Previsto · ' : ''}
                            {i.g ? `${i.g} ${unitOf(i.n)} · ` : ''}
                            {macroLine(i)}
                          </small>
                          {swap === i.id && (
                            <span className="swap-row">
                              <input list="swap-foods" autoFocus placeholder="¿Qué has comido en su lugar?" aria-label="Alimento que lo sustituye" onChange={(e) => swapFood(i, e.target.value)} />
                              <button type="button" className="link-btn" onClick={() => setSwap(null)}>
                                Cancelar
                              </button>
                            </span>
                          )}
                        </span>
                        {i.planned && (
                          <>
                            <button type="button" className="btn small-btn" onClick={() => setSwap(swap === i.id ? null : i.id)}>
                              Cambiar
                            </button>
                            <button type="button" className="btn small-btn primary" aria-label={`Me he comido ${i.n}`} title="Lo he comido" onClick={() => confirmFood(i)}>
                              ✓
                            </button>
                          </>
                        )}
                        <button type="button" className="x-btn" aria-label={`Quitar ${i.n}`} onClick={() => removeFood(d, i.id)}>
                          <Icon name="cerrar" size={14} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </section>

        {/* Añadir */}
        <section className="card add-panel" ref={panel}>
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
          <div className="tool-grid" role="tablist" aria-label="Formas de añadir">
            {TOOLS.map(([id, label, icon]) => (
              <button key={id} role="tab" type="button" aria-selected={tool === id} className={tool === id ? 'on' : ''} onClick={() => setTool(id)}>
                <Icon name={icon} size={18} />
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
    </div>
  );
}
