import { useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { KM_PLAN } from '../../data/plan.js';
import { dayPlan } from '../../lib/plan.js';
import { DAY_NAMES, addDays, dowOf, formatShort, today, weekOf, weekStart } from '../../lib/dates.js';
import { nf, pace, toNum } from '../../lib/training.js';

const TYPES = ['Suave', 'Correr/andar', 'Series', 'Larga', 'Rondas Hyrox', 'Competición'];
const EMPTY = { d: today(), t: 'Suave', km: '', min: '', rpe: '', nota: '' };

export default function RunTab() {
  const { state, addItem, removeItem, notify } = useStore();
  const [form, setForm] = useState(EMPTY);
  const [confirm, setConfirm] = useState(null);
  const d = today();
  const w = Math.min(20, Math.max(1, weekOf(d)));
  const todayPlan = dayPlan(weekOf(d), dowOf(d));
  const from = weekStart(w);
  const to = addDays(from, 6);
  const km = state.runs.filter((r) => r.d >= from && r.d <= to).reduce((a, r) => a + (r.km || 0), 0);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function submit(e) {
    e.preventDefault();
    const kmN = toNum(form.km);
    const minN = toNum(form.min);
    if (!kmN && !minN) {
      notify('Pon los km o los minutos');
      return;
    }
    addItem('runs', { d: form.d || d, t: form.t, km: kmN, min: minN, rpe: toNum(form.rpe), nota: form.nota.trim() });
    notify(`Carrera guardada${kmN && minN ? ` · ${pace(kmN, minN)}` : ''}`);
    setForm({ ...EMPTY, d: form.d });
  }

  const runs = [...state.runs].sort((a, b) => (a.d < b.d ? 1 : -1)).slice(0, 40);

  return (
    <>
      <div className="grid-2">
        <section className="card">
          <h2>Apuntar carrera</h2>
          {todayPlan.run && (
            <p className="note">
              Hoy toca: <b>{todayPlan.run}</b>
            </p>
          )}
          <form className="form form-grid" onSubmit={submit}>
            <label>
              Fecha
              <input type="date" value={form.d} onChange={set('d')} />
            </label>
            <label>
              Tipo
              <select value={form.t} onChange={set('t')}>
                {TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              Km
              <input inputMode="decimal" placeholder="5,2" value={form.km} onChange={set('km')} />
            </label>
            <label>
              Minutos
              <input inputMode="decimal" placeholder="35" value={form.min} onChange={set('min')} />
            </label>
            <label>
              Esfuerzo (1-10)
              <input inputMode="numeric" placeholder="6" value={form.rpe} onChange={set('rpe')} />
            </label>
            <label>
              Notas
              <input placeholder="Cómo fue" value={form.nota} onChange={set('nota')} />
            </label>
            <button className="btn primary full">Guardar carrera</button>
          </form>
        </section>

        <section className="card">
          <h2>Semana {w}</h2>
          <p className="big-km">
            {nf(km)} <small>/ {KM_PLAN[w]} km aprox.</small>
          </p>
          <div className="progress">
            <i style={{ width: `${Math.min(100, (km / KM_PLAN[w]) * 100)}%` }} />
          </div>
          <ul className="plain-list">
            {[1, 3, 4, 5].map((i) => {
              const p = dayPlan(w, i);
              return p.run && p.run !== 'Descanso' ? (
                <li key={i}>
                  <b>{DAY_NAMES[i]}</b> <span>{p.run}</span>
                </li>
              ) : null;
            })}
          </ul>
          <p className="mute small">Todo lo suave, a ritmo de poder hablar. Si una semana cuesta mucho, se repite.</p>
        </section>
      </div>

      <section className="card">
        <h2>Historial</h2>
        {!runs.length && <p className="mute">Aún no hay carreras.</p>}
        <ul className="history">
          {runs.map((r) => (
            <li key={r.id} className="row between">
              <div>
                <b>
                  {formatShort(r.d)} · {r.t}
                </b>
                <small className="mute block">
                  {[r.km != null && `${nf(r.km)} km`, r.min != null && `${nf(r.min)} min`, pace(r.km, r.min), r.rpe != null && `esfuerzo ${r.rpe}`]
                    .filter(Boolean)
                    .join(' · ')}
                  {r.nota && ` · ${r.nota}`}
                </small>
              </div>
              <button
                type="button"
                className={`btn small-btn ${confirm === r.id ? 'danger' : 'ghost'}`}
                onClick={() => (confirm === r.id ? removeItem('runs', r.id) : setConfirm(r.id))}
              >
                {confirm === r.id ? '¿Borrar?' : 'Borrar'}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
