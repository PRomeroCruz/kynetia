import { useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { dayPlan } from '../../lib/plan.js';
import { DAY_NAMES, addDays, dowOf, today, weekOf, weekStart } from '../../lib/dates.js';
import { nf, toNum } from '../../lib/training.js';
import HistoryList from '../../components/HistoryList.jsx';
import { DRILLS, drillsIn, swimLevel, swimSession, swimWorkout } from '../../lib/swim.js';

const STYLES = ['Crol', 'Braza', 'Espalda', 'Mariposa', 'Mixto', 'Técnica / pies'];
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

  // Sesión de hoy (o la próxima de la semana) con sus ejercicios
  const level = swimLevel(state.swims);
  const doneToday = swims.some((x) => x.d === d);
  // La de hoy (si aún no la has hecho) o la siguiente que toca: esta semana o la que viene
  const upcoming = Array.from({ length: 14 }, (_, i) => addDays(d, i)).find((dd, i) => (i > 0 || !doneToday) && dayPlan(weekOf(dd), dowOf(dd)).swimK);
  const nextDay = upcoming || d;
  const nextP = dayPlan(weekOf(nextDay), dowOf(nextDay));
  const workout = swimWorkout(Math.min(20, Math.max(1, weekOf(nextDay))), nextP.swimK || 1, level);
  const whenLabel = nextDay === d ? 'Hoy toca' : nextDay === addDays(d, 1) ? 'Mañana toca' : `El ${['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'][dowOf(nextDay)]} toca`;
  const drills = drillsIn(workout);
  const [open, setOpen] = useState(null);

  return (
    <div className="sport-layout">
      <div className="sport-main">
      <section className="card swim-session">
        <div className="row between">
          <div>
            <p className="eyebrow">{upcoming ? whenLabel : 'Sesión de ejemplo'}</p>
            <h2 className="no-margin">{workout.title}</h2>
          </div>
          <span className="swim-total">{nf(workout.total)} m</span>
        </div>
        <ol className="swim-blocks">
          {workout.blocks.map((b) => (
            <li key={b.name}>
              <b>{b.name}</b>
              <ul>
                {b.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        {drills.length > 0 && (
          <div className="swim-drills">
            <p className="eyebrow">Cómo se hacen los ejercicios</p>
            {drills.map((d) => (
              <details key={d.n}>
                <summary>{d.n}</summary>
                <p>{d.d}</p>
              </details>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <h2>Apuntar natación</h2>
        {!todayPlan.swim && <p className="note">Hoy no toca natación en tu plan, pero puedes apuntar cualquier sesión.</p>}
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

      <section className="card">
        <h2>Ejercicios de técnica</h2>
        <p className="mute small">Mételos al principio de la sesión, después de calentar: 4 × 25 m de cada uno.</p>
        <div className="swim-drills">
          {DRILLS.map((d) => (
            <details key={d.n} open={open === d.n} onToggle={(e) => e.currentTarget.open && setOpen(d.n)}>
              <summary>{d.n}</summary>
              <p>{d.d}</p>
            </details>
          ))}
        </div>
      </section>
      </div>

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
                  <b>{name}</b> <span>{p.swimK ? swimSession(w, p.swimK, level) : 'Natación extra'}</span>
                  {done && <i className="done-mark">✓</i>}
                </li>
              ) : null;
            })}
          </ul>
          {!DAY_NAMES.some((_, i) => dayPlan(w, i).swim) && <p className="mute small">Tu plan no tiene natación esta semana, pero puedes apuntar cualquier sesión.</p>}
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
