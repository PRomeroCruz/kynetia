import { useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { useWorkout } from '../../store/WorkoutContext.jsx';
import { useGuide } from '../../components/Guide.jsx';
import { EQUIP, FOR_SPORT, GOALS_T, INJURIES, LEVELS, generateTraining, toRoutine } from '../../lib/trainplan.js';
import { fmtRest, newDraft } from '../../lib/workout.js';
import { uid } from '../../lib/id.js';

const DEFAULTS = { objetivo: 'hipertrofia', nivel: 'intermedio', dias: 3, minutos: 60, material: ['gym'], lesiones: [], deporte: 'gym' };

/**
 * Asistente de entrenamiento: objetivo, nivel, días, minutos, material, lesiones y deporte
 * → una rutina semanal completa que se ve entera y se guarda en «Tus rutinas».
 */
export default function TrainAssistant({ onStarted }) {
  const { state, setState, updateSettings, notify } = useStore();
  const { setDraft } = useWorkout();
  const { open } = useGuide();
  const [o, setO] = useState(() => ({ ...DEFAULTS, ...(state.settings.trainPrefs || {}) }));
  const [plan, setPlan] = useState(null);
  const [saved, setSaved] = useState(null); // ids de las rutinas guardadas
  const set = (k, v) => setO((x) => ({ ...x, [k]: v }));
  const toggle = (k, v) => set(k, o[k].includes(v) ? o[k].filter((x) => x !== v) : [...o[k], v]);

  function make() {
    updateSettings({ trainPrefs: o });
    setPlan(generateTraining(o));
    setSaved(null);
  }

  function save() {
    const routines = plan.days.map((d) => ({ id: uid(), ...toRoutine(plan.title, d) }));
    setState((s) => ({ ...s, customRoutines: [...(s.customRoutines || []), ...routines] }));
    setSaved(routines.map((r) => r.id));
    notify(`${routines.length} rutinas guardadas en Entreno → Gimnasio → Tus rutinas`);
    return routines;
  }

  function start() {
    const ids = saved || save().map((r) => r.id);
    const list = [...(state.customRoutines || []), ...plan.days.map((d, i) => ({ id: ids[i], ...toRoutine(plan.title, d) }))];
    setDraft(newDraft(ids[0], state.workouts, list, {}, state.settings?.restPrefs));
    onStarted?.();
  }

  return (
    <div className="diet-ai">
      <section className="card">
        <p className="eyebrow">Asistente de entrenamiento</p>
        <h2 className="no-margin">Tu rutina a medida</h2>
        <p className="mute small">Cuéntame qué quieres mejorar y con qué cuentas, y te monto la semana entera con series, repeticiones y descansos. Funciona con reglas de entrenamiento y la biblioteca de ejercicios (no usa ninguna IA externa).</p>

        <div className="diet-form">
          <label>
            Qué quieres mejorar
            <select value={o.objetivo} onChange={(e) => set('objetivo', e.target.value)}>
              {Object.entries(GOALS_T).map(([k, g]) => (
                <option key={k} value={k}>
                  {g.n}
                </option>
              ))}
            </select>
            <small className="mute">{GOALS_T[o.objetivo]?.d}</small>
          </label>
          <label>
            Nivel
            <select value={o.nivel} onChange={(e) => set('nivel', e.target.value)}>
              {Object.entries(LEVELS).map(([k, n]) => (
                <option key={k} value={k}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            Para qué deporte
            <select value={o.deporte} onChange={(e) => set('deporte', e.target.value)}>
              {Object.entries(FOR_SPORT).map(([k, s]) => (
                <option key={k} value={k}>
                  {s.n}
                </option>
              ))}
            </select>
          </label>
          <div className="diet-field">
            <span>Días por semana</span>
            <div className="seg-row compact" role="radiogroup" aria-label="Días por semana">
              {[2, 3, 4, 5, 6].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={o.dias === n} className={o.dias === n ? 'on' : ''} onClick={() => set('dias', n)}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div className="diet-field">
            <span>Minutos por sesión</span>
            <div className="seg-row compact" role="radiogroup" aria-label="Minutos por sesión">
              {[30, 45, 60, 75, 90].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={o.minutos === n} className={o.minutos === n ? 'on' : ''} onClick={() => set('minutos', n)}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div className="diet-field full">
            <span>Material</span>
            <div className="chip-pick">
              {Object.entries(EQUIP).map(([k, n]) => (
                <button key={k} type="button" aria-pressed={o.material.includes(k)} className={o.material.includes(k) ? 'on' : ''} onClick={() => toggle('material', k)}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div className="diet-field full">
            <span>¿Alguna lesión o molestia?</span>
            <div className="chip-pick">
              {Object.entries(INJURIES).map(([k, n]) => (
                <button key={k} type="button" aria-pressed={o.lesiones.includes(k)} className={o.lesiones.includes(k) ? 'on' : ''} onClick={() => toggle('lesiones', k)}>
                  {n}
                </button>
              ))}
            </div>
          </div>
        </div>
        <button type="button" className="btn primary diet-go" onClick={make}>
          {plan ? 'Volver a generar' : 'Crear mi rutina'}
        </button>
      </section>

      {plan && (
        <section className="card diet-result">
          <div className="row between diet-result-head">
            <div>
              <p className="eyebrow no-margin">Tu rutina</p>
              <h2 className="no-margin">{plan.title}</h2>
            </div>
            <div className="row nowrap">
              <button type="button" className="btn" disabled={!!saved} onClick={save}>
                {saved ? 'Guardada' : 'Guardar en mis rutinas'}
              </button>
              <button type="button" className="btn primary" onClick={start}>
                Empezar el día 1
              </button>
            </div>
          </div>
          <ul className="guide-tips train-tips">
            {plan.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <ol className="diet-meals">
            {plan.days.map((d) => (
              <li key={d.name}>
                <div className="diet-meal-head">
                  <div className="grow">
                    <b>{d.name}</b>
                    <small className="mute block">
                      {d.items.length} ejercicios · unos {d.min} minutos con el calentamiento
                    </small>
                  </div>
                </div>
                <table className="train-table">
                  <thead>
                    <tr>
                      <th>Ejercicio</th>
                      <th>Series</th>
                      <th>Reps</th>
                      <th>Descanso</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.items.map((x) => (
                      <tr key={x.n}>
                        <td>
                          <button type="button" className="link-text" onClick={() => open(x.n)}>
                            {x.n}
                          </button>
                          {x.note && <small className="mute block">{x.note}</small>}
                        </td>
                        <td>{x.sets}</td>
                        <td>{x.reps}</td>
                        <td>{fmtRest(x.rest)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
