import { useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { targets } from '../../lib/metabolism.js';
import { addDays, formatLong, today } from '../../lib/dates.js';
import { unitOf } from '../../lib/nutrition.js';
import AssistDock from '../../components/AssistDock.jsx';
import Select from '../../components/Select.jsx';
import { ALLERGENS, BUDGETS, DIETS, FOCUS, TIMES, generateDiet, rerollMeal, shoppingList } from '../../lib/dietplan.js';

const fmt = (n) => Math.round(n).toLocaleString('es-ES');
const label = (n) => n.replace(' (ml)', '');
const DEFAULTS = { comidas: 5, enfoque: 'equilibrada', dieta: 'omnivora', tiempo: 'normal', presupuesto: 'medio', alergias: [], evitar: '', peticion: '' };

/**
 * Asistente de dieta: con tus calorías y lo que eliges (comidas al día, prioridad,
 * tipo de alimentación, tiempo, presupuesto, alergias y lo que no te gusta) arma
 * un día de comidas con los gramos. Lo puedes pasar a tu diario para ir marcando
 * lo que comes o cambiar un alimento por otro.
 */
export default function DietAssistant({ onSent }) {
  const { state, updateSettings, setState, notify } = useStore();
  const t = targets(state);
  const [o, setO] = useState(() => ({ ...DEFAULTS, ...(state.settings.dietPrefs || {}), kcal: t?.k || 2200 }));
  const [plan, setPlan] = useState(null);
  const [seed, setSeed] = useState(() => Date.now() % 100000);
  const [day, setDay] = useState(today());
  const [view, setView] = useState(false);
  const [shopDays, setShopDays] = useState(7);
  const set = (k, v) => setO((x) => ({ ...x, [k]: v }));
  const toggleAllergen = (a) => set('alergias', o.alergias.includes(a) ? o.alergias.filter((x) => x !== a) : [...o.alergias, a]);

  function make(nextSeed = seed) {
    const { kcal, ...prefs } = o;
    updateSettings({ dietPrefs: prefs });
    setSeed(nextSeed);
    setPlan(generateDiet({ ...o, semilla: nextSeed }));
    setView(true);
  }

  function send() {
    if (!plan) return;
    const items = plan.meals.flatMap((m) => m.items.map((x) => ({ id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, ...x, m: m.meal, src: 'plan', planned: true })));
    setState((s) => ({ ...s, food: { ...s.food, [day]: [...(s.food[day] || []).filter((x) => !x.planned), ...items] } }));
    notify(`Dieta pasada a tu diario (${day === today() ? 'hoy' : formatLong(day)}): marca cada cosa cuando te la comas`);
    setPlan(null);
    setView(false);
    onSent?.(day);
  }

  const pct = (v) => (plan ? Math.round(((v || 0) / (plan.total.k || 1)) * 100) : 0);

  const panel = (
    <>
        <p className="eyebrow">Asistente de dieta</p>
        <h2 className="no-margin">Tu dieta a medida</h2>
        <p className="mute small">Dime cómo quieres comer y te preparo un día completo con los gramos de cada cosa. Funciona con reglas de nutrición deportiva y tu base de alimentos (no usa ninguna IA externa).</p>

        <div className="assist-fields">
          <label>
            Calorías al día
            <input inputMode="numeric" value={o.kcal} onChange={(e) => set('kcal', e.target.value.replace(/\D/g, ''))} />
            <small className="mute">{t ? `Tu objetivo: ${fmt(t.k)} kcal y ${t.p} g de proteína` : 'Apunta tu peso para calcularlas'}</small>
          </label>
          <div className="diet-field">
            <span>Comidas al día</span>
            <div className="seg-row compact" role="radiogroup" aria-label="Comidas al día">
              {[3, 4, 5, 6].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={o.comidas === n} className={o.comidas === n ? 'on' : ''} onClick={() => set('comidas', n)}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div className="diet-field">
            <span>Prioridad</span>
            <Select inline title="Prioridad" value={o.enfoque} onChange={(e) => set('enfoque', e.target.value)}>
              {Object.entries(FOCUS).map(([k, f]) => (
                <option key={k} value={k}>
                  {f.n}
                </option>
              ))}
            </Select>
          </div>
          <div className="diet-field">
            <span>Tipo de alimentación</span>
            <Select inline title="Tipo de alimentación" value={o.dieta} onChange={(e) => set('dieta', e.target.value)}>
              {Object.entries(DIETS).map(([k, f]) => (
                <option key={k} value={k}>
                  {f.n}
                </option>
              ))}
            </Select>
          </div>
          <div className="diet-field">
            <span>Tiempo para cocinar</span>
            <Select inline title="Tiempo para cocinar" value={o.tiempo} onChange={(e) => set('tiempo', e.target.value)}>
              {Object.entries(TIMES).map(([k, [n]]) => (
                <option key={k} value={k}>
                  {n}
                </option>
              ))}
            </Select>
          </div>
          <div className="diet-field">
            <span>Presupuesto</span>
            <Select inline title="Presupuesto" value={o.presupuesto} onChange={(e) => set('presupuesto', e.target.value)}>
              {Object.entries(BUDGETS).map(([k, [n]]) => (
                <option key={k} value={k}>
                  {n}
                </option>
              ))}
            </Select>
          </div>
          <div className="diet-field">
            <span>Alergias o intolerancias</span>
            <div className="chip-pick">
              {Object.entries(ALLERGENS).map(([k, n]) => (
                <button key={k} type="button" aria-pressed={o.alergias.includes(k)} className={o.alergias.includes(k) ? 'on' : ''} onClick={() => toggleAllergen(k)}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <label>
            Alimentos que no quieres (separados por comas)
            <input value={o.evitar} maxLength={120} placeholder="Por ejemplo: salmón, champiñones, garbanzos" onChange={(e) => set('evitar', e.target.value)} />
          </label>
          <label className="assist-ask">
            <span className="row between assist-ask-head">
              ¿Algo más que quieras?
              {state.settings.dietPrefs?.peticion && o.peticion === state.settings.dietPrefs.peticion && (
                <button type="button" className="link-btn" onClick={() => set('peticion', '')}>
                  Es lo de la última vez · Borrar
                </button>
              )}
            </span>
            <textarea rows={3} maxLength={300} value={o.peticion || ''} placeholder="Por ejemplo: sin lactosa, más proteína, algo rápido y barato, no me gusta el brócoli…" onChange={(e) => set('peticion', e.target.value)} />
            <small className="mute">Lo aplicamos a tu dieta y te decimos qué hemos entendido.</small>
          </label>
        </div>
        <button type="button" className="btn primary diet-go" onClick={() => make(seed)}>
          {plan ? 'Volver a generar con estos datos' : 'Generar mi dieta'}
        </button>
        {plan && !view && (
          <button type="button" className="btn ghost diet-go" onClick={() => setView(true)}>
            Ver la última propuesta
          </button>
        )}
    </>
  );

  const result = plan && (
        <section className="diet-result">
          <div className="row between diet-result-head">
            <div>
              <p className="eyebrow no-margin">Tu día de comidas</p>
              <h2 className="no-margin">
                {fmt(plan.total.k)} kcal <small className="mute">de {fmt(plan.target)}</small>
              </h2>
              <p className="mute small no-margin">
                Proteína {fmt(plan.total.p)} g ({pct(plan.total.p * 4)} %) · Hidratos {fmt(plan.total.c)} g ({pct(plan.total.c * 4)} %) · Grasa {fmt(plan.total.f)} g ({pct(plan.total.f * 9)} %)
              </p>
            </div>
            <button type="button" className="btn" onClick={() => make((seed * 7 + 13) % 100000)}>
              Otra propuesta
            </button>
          </div>
          {plan.note && <p className="note assist-note">{plan.note}</p>}
          {plan.missing.length > 0 && <p className="note">Con esos filtros no hay opciones para: {plan.missing.join(', ')}. Quita alguna alergia o algún alimento a evitar.</p>}

          <ol className="diet-meals">
            {plan.meals.map((m, i) => (
              <li key={m.meal}>
                <div className="diet-meal-head">
                  <div className="grow">
                    <p className="eyebrow no-margin">{m.meal}</p>
                    <b>{m.n}</b>
                    <small className="mute block">
                      {fmt(m.k)} kcal · P {m.p} · H {m.c} · G {m.f}
                      {m.time ? ` · ${m.time} min` : ''}
                    </small>
                  </div>
                  {!m.empty && (
                    <button type="button" className="btn small-btn ghost" onClick={() => setPlan(rerollMeal(plan, i, o, Date.now() % 100000))}>
                      Cambiar plato
                    </button>
                  )}
                </div>
                <ul>
                  {m.items.map((x) => (
                    <li key={x.n}>
                      <span>{label(x.n)}</span>
                      <b>
                        {fmt(x.g)} {unitOf(x.n)}
                      </b>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>

          <div className="diet-send">
            <div className="diet-field">
              <span>Pasarla a mi diario de</span>
              <Select inline title="Pasarla a mi diario de" value={day} onChange={(e) => setDay(e.target.value)}>
                <option value={today()}>Hoy</option>
                <option value={addDays(today(), 1)}>Mañana</option>
                <option value={addDays(today(), 2)}>Pasado mañana</option>
              </Select>
            </div>
            <button type="button" className="btn primary" onClick={send}>
              Pasar a mi diario
            </button>
            <small className="mute">Quedan como «previstas»: las marcas con ✓ cuando te las comes, o cambias un alimento por otro.</small>
          </div>

          {/* Lista de la compra para repetir este día varios días */}
          <div className="diet-shop">
            <div className="row between">
              <div>
                <p className="eyebrow no-margin">Lista de la compra</p>
                <small className="mute">Si repites este día:</small>
              </div>
              <div className="chl-days diet-shop-days" role="radiogroup" aria-label="Días">
                {[1, 3, 7].map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={shopDays === n} className={shopDays === n ? 'on' : ''} onClick={() => setShopDays(n)}>
                    {n === 1 ? '1 día' : `${n} días`}
                  </button>
                ))}
              </div>
            </div>
            <ul className="diet-shop-list">
              {shoppingList(plan, shopDays).map((x) => (
                <li key={x.n}>
                  <span>{x.n}</span>
                  <b>{x.amount}</b>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="btn ghost small-btn"
              onClick={() => {
                const txt = `Lista de la compra (${shopDays} ${shopDays === 1 ? 'día' : 'días'})\n` + shoppingList(plan, shopDays).map((x) => `- ${x.n}: ${x.amount}`).join('\n');
                navigator.clipboard?.writeText(txt).then(() => notify('Lista copiada: pégala en tus notas o en WhatsApp'), () => notify('No se ha podido copiar'));
              }}
            >
              Copiar la lista
            </button>
          </div>
        </section>
  );

  return (
    <AssistDock
      id="diet"
      label="Asistente de dieta"
      cta="Crear mi dieta"
      intro="Dime cómo quieres comer y te preparo el día con los gramos."
      panel={panel}
      result={result}
      ready={!!plan}
      readyText="Tu dieta está lista"
      view={view}
      setView={setView}
    />
  );
}
