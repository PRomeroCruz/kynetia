import { useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { GOALS, targets } from '../../lib/metabolism.js';
import { GUIDE_TIPS, mealPlan } from '../../lib/mealplan.js';
import { today } from '../../lib/dates.js';

const fmt = (n) => Math.round(n).toLocaleString('es-ES');
const grams = (x) => `${fmt(x.g)} ${x.n.includes('(ml)') ? 'ml' : 'g'}`;
const label = (n) => n.replace(' (ml)', '');

/* Guía de comidas del día según tu objetivo, tus calorías y tu proteína */
export default function MealGuide({ d = today(), onAdded }) {
  const { state, addFood, notify } = useStore();
  const [shift, setShift] = useState({});
  const t = targets(state);
  const objetivo = state.settings.objetivo || 'volumen';

  if (!t)
    return (
      <section className="card">
        <h2>Tu guía de comidas</h2>
        <p className="mute">Apunta tu peso (arriba, en Comida, o en Progreso) y te preparo un plan de comidas con los gramos de cada cosa.</p>
      </section>
    );

  const plan = mealPlan(t, objetivo, d, shift);
  const total = plan.reduce((a, m) => ({ k: a.k + m.kcal, p: a.p + m.p }), { k: 0, p: 0 });
  const already = (meal) => (state.food[d] || []).some((x) => x.m === meal);

  function addMeal(m) {
    m.items.forEach((x) => addFood(d, { n: x.n, g: x.g, k: x.k, p: x.p, c: x.c, f: x.f, m: m.meal, src: 'guide' }));
    notify(`Añadido a ${m.meal}: ${m.name}`);
    onAdded?.();
  }

  return (
    <div className="guide">
      <section className="card guide-head">
        <div>
          <p className="eyebrow">Objetivo: {GOALS[objetivo]?.label || 'Volumen limpio'}</p>
          <h2 className="no-margin">Tu guía de comidas</h2>
          <p className="mute small no-margin">
            Para llegar a <b>{fmt(t.k)} kcal</b> y <b>{t.p} g de proteína</b>. Los gramos ya están calculados para ti; cada día cambian los platos.
          </p>
        </div>
        <ul className="guide-tips">
          {(GUIDE_TIPS[objetivo] || GUIDE_TIPS.volumen).map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </section>

      <div className="guide-grid">
        {plan.map((m) => (
          <section key={m.meal} className="card guide-meal">
            <div className="row between">
              <p className="eyebrow no-margin">{m.meal}</p>
              <small className="mute">
                {fmt(m.kcal)} kcal · {Math.round(m.p)} g prot
              </small>
            </div>
            <h3>{m.name}</h3>
            <ul className="guide-items">
              {m.items.map((x) => (
                <li key={x.n}>
                  <span>{label(x.n)}</span>
                  <b>{grams(x)}</b>
                </li>
              ))}
            </ul>
            <div className="row">
              <button type="button" className={`btn small-btn ${already(m.meal) ? 'ghost' : 'primary'}`} onClick={() => addMeal(m)}>
                {already(m.meal) ? 'Añadir también' : 'Me lo como: añadir'}
              </button>
              {m.options > 1 && (
                <button type="button" className="btn small-btn ghost" onClick={() => setShift({ ...shift, [m.meal]: (shift[m.meal] || 0) + 1 })}>
                  Otra opción
                </button>
              )}
            </div>
          </section>
        ))}
      </div>

      <p className="mute small guide-foot">
        Total de la guía: {fmt(total.k)} kcal y {Math.round(total.p)} g de proteína. Es orientativa: si tienes alergias, alguna enfermedad o necesitas una dieta
        concreta, consulta con un dietista-nutricionista.
      </p>
    </div>
  );
}
