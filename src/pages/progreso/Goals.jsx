import { useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { GOAL_TYPES, goalProgress } from '../../lib/progress.js';
import { allExerciseNames, exInfo, nf, toNum } from '../../lib/training.js';
import { currentWeight } from '../../lib/nutrition.js';
import { liftHistory } from '../../lib/progress.js';

const EMPTY = { type: 'peso', ex: 'Press banca en Smith', target: '' };

export default function Goals() {
  const { state, addItem, removeItem, notify } = useStore();
  const [form, setForm] = useState(EMPTY);
  const [adding, setAdding] = useState(false);
  const goals = state.goals || [];
  const lifts = allExerciseNames().filter((n) => exInfo(n).unit === 'kg');

  function startValue(type, ex) {
    if (type === 'peso') return currentWeight(state) ?? 0;
    if (type === 'ejercicio') return Math.max(0, ...liftHistory(state, ex).map((p) => p.v));
    if (type === 'carrera') return Math.max(0, ...state.runs.map((r) => r.km || 0));
    return state.workouts.length;
  }

  function onAdd(e) {
    e.preventDefault();
    const target = toNum(form.target);
    if (!target || target <= 0) return notify('Pon la meta');
    const t = GOAL_TYPES[form.type];
    const name = form.type === 'ejercicio' ? `${form.ex}: ${nf(target)} kg` : form.type === 'peso' ? `Pesar ${nf(target)} kg` : form.type === 'carrera' ? `Correr ${nf(target)} km seguidos` : `${target} ${t.unit}`;
    addItem('goals', { type: form.type, ex: form.type === 'ejercicio' ? form.ex : null, target, start: startValue(form.type, form.ex), n: name });
    setForm(EMPTY);
    setAdding(false);
    notify('Objetivo creado');
  }

  return (
    <section className="card">
      <div className="row between">
        <h2 className="no-margin">Objetivos</h2>
        <button type="button" className={`btn small-btn ${adding ? 'ghost' : 'primary'}`} onClick={() => setAdding(!adding)}>
          {adding ? 'Cancelar' : 'Nuevo objetivo'}
        </button>
      </div>

      {adding && (
        <form className="form form-grid goal-form" onSubmit={onAdd}>
          <label>
            Tipo
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {Object.entries(GOAL_TYPES).map(([id, t]) => (
                <option key={id} value={id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          {form.type === 'ejercicio' && (
            <label>
              Ejercicio
              <select value={form.ex} onChange={(e) => setForm({ ...form, ex: e.target.value })}>
                {lifts.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          )}
          <label>
            Meta ({GOAL_TYPES[form.type].unit})
            <input inputMode="decimal" placeholder={GOAL_TYPES[form.type].hint} value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} />
          </label>
          <button className="btn primary full">Crear objetivo</button>
        </form>
      )}

      {!goals.length && !adding && <p className="mute">Ponte metas concretas: tu peso para el verano, 100 kg en press banca, correr 21 km… y aquí verás cuánto te falta.</p>}

      <ul className="goals">
        {goals.map((g) => {
          const p = goalProgress(state, g);
          const unit = GOAL_TYPES[g.type]?.unit || '';
          return (
            <li key={g.id} className={p.done ? 'done' : ''}>
              <div className="row between">
                <b>{g.n}</b>
                <button type="button" className="btn ghost small-btn" onClick={() => removeItem('goals', g.id)} aria-label={`Borrar objetivo ${g.n}`}>
                  Borrar
                </button>
              </div>
              <div className="meter-track">
                <i style={{ width: `${Math.max(2, p.pct * 100)}%` }} />
              </div>
              <small className="mute">
                {p.done ? '¡Cumplido! ' : ''}
                Ahora {nf(p.now)} {unit} · meta {nf(g.target)} {unit} · {Math.round(p.pct * 100)} %
              </small>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
