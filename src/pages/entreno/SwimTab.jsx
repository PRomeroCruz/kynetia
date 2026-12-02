import { useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { dayPlan } from '../../lib/plan.js';
import { DAY_NAMES, addDays, dowOf, today, weekOf, weekStart } from '../../lib/dates.js';
import { nf, toNum } from '../../lib/training.js';
import HistoryList from '../../components/HistoryList.jsx';

const STYLES = ['Crol', 'Braza', 'Espalda', 'Mixto', 'Técnica / pies'];
const EMPTY = { d: today(), t: 'Crol', m: '', min: '', nota: '' };

/* Ritmo de natación: minutos por cada 100 m */
const pace100 = (m, min) => {
  if (!m || !min) return '';
  const p = (min * 100) / m;
  const mm = Math.floor(p);
  const ss = Math.round((p - mm) * 60);
  return `${mm}:${String(ss === 60 ? 0 : ss).padStart(2, '0')} /100 m`;
};

export default function SwimTab() {
  const { state, addItem, removeItem, notify } = useStore();
  const [form, setForm] = useState(EMPTY);
  const d = today();
  const todayPlan = dayPlan(weekOf(d), dowOf(d));
  const swims = [...(state.swims || [])].sort((a, b) => (a.d < b.d ? 1 : -1));
  const w = Math.min(20, Math.max(1, weekOf(d)));
  const from = weekStart(w);
  const to = addDays(from, 6);
  const weekM = swims.filter((s) => s.d >= from && s.d <= to).reduce((a, s) => a + (s.m || 0), 0);
  const total = swims.reduce((a, s) => a + (s.m || 0), 0);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function submit(e) {
    e.preventDefault();
    const m = toNum(form.m);
    const min = toNum(form.min);
    if (!m && !min) return notify('Pon los metros o los minutos');
    addItem('swims', { d: form.d || d, t: form.t, m, min, nota: form.nota.trim() });
    notify(`Natación guardada${m && min ? ` · ${pace100(m, min)}` : ''}`);
    setForm({ ...EMPTY, d: form.d });
  }

  return (
    <div className="sport-layout">
      <section className="card">
        <h2>Apuntar natación</h2>
        <p className="note">{todayPlan.swim ? <>Hoy toca: <b>{todayPlan.swim}</b></> : 'Nada suave a ritmo cómodo: es para recuperar las piernas, no para cansarte.'}</p>
        <form className="form form-grid" onSubmit={submit}>
          <label>
            Fecha
            <input type="date" value={form.d} onChange={set('d')} />
          </label>
          <label>
            Estilo
            <select value={form.t} onChange={set('t')}>
              {STYLES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Metros
            <input inputMode="numeric" placeholder="800" value={form.m} onChange={set('m')} />
          </label>
          <label>
            Minutos
            <input inputMode="decimal" placeholder="25" value={form.min} onChange={set('min')} />
          </label>
          <label className="full">
            Nota
            <input value={form.nota} onChange={set('nota')} maxLength={120} placeholder="Cómo te has sentido…" />
          </label>
          <button className="btn primary full">Guardar natación</button>
        </form>
      </section>

      <div className="sport-side">
        <section className="card">
          <h2>Semana {w}</h2>
          <p className="big-km">
            {nf(weekM)} <small>m esta semana · {nf(total / 1000)} km en total</small>
          </p>
          <ul className="plain-list">
            {DAY_NAMES.map((name, i) => {
              const p = dayPlan(w, i);
              const dd = addDays(from, i);
              const done = swims.some((x) => x.d === dd);
              return p.swim || done ? (
                <li key={name} className={`${done ? 'is-done' : ''} ${dd === d ? 'is-today' : ''}`}>
                  <b>{name}</b> <span>{p.swim || 'Natación extra'}</span>
                  {done && <i className="done-mark">✓</i>}
                </li>
              ) : null;
            })}
          </ul>
          {!DAY_NAMES.some((_, i) => dayPlan(w, i).swim) && <p className="mute small">Tu plan no tiene natación esta semana, pero puedes apuntar cualquier sesión.</p>}
          <p className="mute small">Nada suave a ritmo cómodo: es para soltar las piernas y recuperar, no para cansarte.</p>
        </section>

          <section className="card">
            <h2>Historial</h2>
            <HistoryList
              empty="Aún no has apuntado natación."
              onRemove={(id) => removeItem('swims', id)}
              items={swims.map((x) => ({
                id: x.id,
                d: x.d,
                title: x.t,
                stats: [x.m && `${nf(x.m)} m`, x.min && `${nf(x.min)} min`, pace100(x.m, x.min)],
                note: x.nota
              }))}
            />
          </section>
      </div>
    </div>
  );
}
