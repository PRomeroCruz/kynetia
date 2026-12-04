import { useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { dayPlan, kmPlan, sportsOf } from '../../lib/plan.js';
import { DAY_NAMES, addDays, dowOf, today, weekLabel, weekOf, weekStart } from '../../lib/dates.js';
import { nf, pace, toNum } from '../../lib/training.js';
import HistoryList from '../../components/HistoryList.jsx';
import IntervalBuilder, { blockText, draftFrom, emptyDraft } from '../../components/IntervalBuilder.jsx';

const TYPES = ['Suave', 'Correr/andar', 'Series', 'Tempo', 'Larga', 'Rondas Hyrox', 'Competición'];
const EMPTY = { d: today(), t: 'Suave', km: '', min: '', rpe: '', nota: '' };

export default function RunTab() {
  const { state, addItem, removeItem, updateItem, notify } = useStore();
  const [form, setForm] = useState(EMPTY);
  const [draft, setDraft] = useState(emptyDraft);
  const repeat = (x, edit = false) => {
    setDraft(draftFrom(x, edit));
    document.getElementById('bloques-run')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const setsExtra = (x) =>
    x.sets?.length ? (
      <details className="swim-hist-sets">
        <summary>{x.sets.length} bloques</summary>
        <ul>
          {x.sets.map((st, i) => (
            <li key={i}>{blockText(st)}</li>
          ))}
        </ul>
        <div className="row">
          <button type="button" className="btn small-btn ghost" onClick={() => repeat(x, true)}>
            Editar bloques
          </button>
          <button type="button" className="btn small-btn ghost" onClick={() => repeat(x)}>
            Repetir esta sesión
          </button>
        </div>
      </details>
    ) : null;
  const d = today();
  const w = weekOf(d); // semana interna (fechas y plan del día)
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
      <div className="sport-layout">
        <div className="sport-main">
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
                {TYPES.filter((t) => t !== 'Rondas Hyrox' || sportsOf(state).includes('hyrox')).map((t) => (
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
        <IntervalBuilder sport="run" draft={draft} setDraft={setDraft} />
        </div>

        <div className="sport-side">
          <section className="card">
            <h2>{weekLabel(w) || 'Esta semana'}</h2>
            <p className="big-km">
              {nf(km)} <small>/ {kmPlan(w)} km aprox.</small>
            </p>
            <div className="progress">
              <i style={{ width: `${Math.min(100, (km / (kmPlan(w) || 1)) * 100)}%` }} />
            </div>
            <ul className="plain-list">
              {DAY_NAMES.map((name, i) => {
                const p = dayPlan(w, i);
                const dd = addDays(from, i);
                const done = state.runs.some((r) => r.d === dd);
                return p.run && p.run !== 'Descanso' ? (
                  <li key={name} className={`${done ? 'is-done' : ''} ${dd === d ? 'is-today' : ''}`}>
                    <b>{name}</b> <span>{p.run}</span>
                    {done && <i className="done-mark">✓</i>}
                  </li>
                ) : null;
              })}
            </ul>
            <p className="mute small">Todo lo suave, a ritmo de poder hablar. Si una semana cuesta mucho, se repite.</p>
          </section>

          <section className="card">
            <h2>Historial</h2>
            <HistoryList
              empty="Aún no hay carreras."
              onRemove={(id) => removeItem('runs', id)}
              onEdit={(id, patch) => updateItem('runs', id, patch)}
              fields={[
                { k: 'd', label: 'Fecha', type: 'date' },
                { k: 'name', label: 'Nombre', type: 'text' },
                { k: 'km', label: 'Km', type: 'num' },
                { k: 'min', label: 'Minutos', type: 'num' },
                { k: 'rpe', label: 'Esfuerzo (1-10)', type: 'num' },
                { k: 'nota', label: 'Nota', type: 'text' }
              ]}
              items={runs.map((r) => ({
                raw: r,
                id: r.id,
                d: r.d,
                title: r.name || r.t,
                stats: [r.km != null && `${nf(r.km)} km`, r.min != null && `${nf(r.min)} min`, pace(r.km, r.min), r.rpe != null && `esfuerzo ${r.rpe}/10`],
                note: r.nota,
                extra: setsExtra(r)
              }))}
            />
          </section>
        </div>
      </div>
    </>
  );
}
