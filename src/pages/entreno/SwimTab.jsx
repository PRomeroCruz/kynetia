import { useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { dayPlan } from '../../lib/plan.js';
import { DAY_NAMES, addDays, dowOf, progWeek, today, weekLabel, weekOf, weekStart } from '../../lib/dates.js';
import { nf } from '../../lib/training.js';
import HistoryList from '../../components/HistoryList.jsx';
import SwimBuilder, { newSet, pace100 } from '../../components/SwimBuilder.jsx';
import { DRILLS, FOCUS, SWIM_STYLES, drillsIn, planSwim, setText, setsSummary, swimLevel } from '../../lib/swim.js';

const DAY_FULL = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

export default function SwimTab() {
  const { state, removeItem, updateSettings } = useStore();
  const [draft, setDraft] = useState(() => ({ name: '', sets: [newSet()] }));
  const [open, setOpen] = useState(null);
  const d = today();
  const todayPlan = dayPlan(weekOf(d), dowOf(d));
  const swims = [...(state.swims || [])].sort((a, b) => (a.d < b.d ? 1 : -1));
  const w = weekOf(d); // semana interna (fechas y plan del día)
  const from = weekStart(w);
  const to = addDays(from, 6);
  const weekM = swims.filter((s) => s.d >= from && s.d <= to).reduce((a, s) => a + (s.m || 0), 0);
  const total = swims.reduce((a, s) => a + (s.m || 0), 0);
  const focus = state.settings?.swimFocus || '';

  // La de hoy (si aún no la has hecho) o la siguiente que toca: esta semana o la que viene
  const level = swimLevel(state.swims);
  const doneToday = swims.some((x) => x.d === d);
  const upcoming = Array.from({ length: 14 }, (_, i) => addDays(d, i)).find((dd, i) => (i > 0 || !doneToday) && dayPlan(weekOf(dd), dowOf(dd)).swimK);
  const nextDay = upcoming || d;
  const nextP = dayPlan(weekOf(nextDay), dowOf(nextDay));
  const workout = planSwim(Math.min(20, Math.max(1, progWeek(weekOf(nextDay)))), nextP.swimK || 1, level, focus);
  const whenLabel = nextDay === d ? 'Hoy toca' : nextDay === addDays(d, 1) ? 'Mañana toca' : `El ${DAY_FULL[dowOf(nextDay)]} toca`;
  const drills = drillsIn(workout);

  const loadPlan = () => {
    setDraft({ name: workout.focus ? FOCUS[workout.focus].n : 'Sesión del plan', sets: workout.sets.map((x) => ({ ...newSet(), ...x, id: newSet().id })) });
    document.getElementById('apuntar-natacion')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const repeat = (x, edit = false) => {
    setDraft({ name: x.name || '', sets: x.sets?.length ? x.sets.map((s) => newSet(s)) : [newSet({ dist: x.m || 1000, style: SWIM_STYLES.includes(x.t) ? x.t : 'Crol' })], ...(edit ? { editId: x.id, d: x.d, min: x.min, nota: x.nota } : {}) });
    document.getElementById('apuntar-natacion')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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
        <div className="chips swim-focus" role="radiogroup" aria-label="Enfoque de tus sesiones">
          <button type="button" role="radio" aria-checked={!focus} className={!focus ? 'on' : ''} onClick={() => updateSettings({ swimFocus: '' })}>
            Variado (plan)
          </button>
          {Object.entries(FOCUS).map(([k, f]) => (
            <button type="button" role="radio" aria-checked={focus === k} key={k} className={focus === k ? 'on' : ''} onClick={() => updateSettings({ swimFocus: k })}>
              {f.n}
            </button>
          ))}
        </div>
        <p className="mute small swim-focus-d">{focus ? FOCUS[focus].d : 'Rota técnica, series y nado continuo durante la semana.'} Los metros siguen tu plan y tu nivel.</p>
        <ol className="swim-blocks">
          {workout.blocks.map((b, bi) => (
            <li key={`${b.name}${bi}`}>
              <b>{b.name}</b>
              <ul>
                {b.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <button type="button" className="btn swim-edit" onClick={loadPlan}>
          Editar y apuntar esta sesión
        </button>
        {drills.length > 0 && (
          <div className="swim-drills">
            <p className="eyebrow">Ejercicios de técnica de esta sesión</p>
            <div className="drill-chips">
              {drills.map((x) => (
                <button key={x.n} type="button" onClick={() => setOpen(x.n)}>
                  {x.n}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <SwimBuilder draft={draft} setDraft={setDraft} planSets={workout.sets} level={level} hint={todayPlan.swim ? '' : 'Hoy no toca natación en tu plan, pero puedes apuntar cualquier sesión.'} />

      </div>

      <div className="sport-side">
        <section className="card">
          <h2>{weekLabel(w) || 'Esta semana'}</h2>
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
        </section>

        <section className="card">
          <h2>Ejercicios de técnica</h2>
          <p className="mute small">Después de calentar, 4 × 25 m de cada uno. Toca uno para ver cómo se hace.</p>
          <div className="drill-chips">
            {DRILLS.map((x) => (
              <button key={x.n} type="button" className={drills.some((q) => q.n === x.n) ? 'on' : ''} onClick={() => setOpen(x.n)}>
                {x.n}
              </button>
            ))}
          </div>
          {open && (
            <div className="sport-pick-modal" role="dialog" aria-modal="true" aria-label={open} onClick={(e) => e.target === e.currentTarget && setOpen(null)}>
              <div className="sport-pick-box drill-box">
                <div className="row between">
                  <h2 className="no-margin">{open}</h2>
                  <button type="button" className="icon-btn" aria-label="Cerrar" onClick={() => setOpen(null)}>
                    ×
                  </button>
                </div>
                <p>{DRILLS.find((x) => x.n === open)?.d}</p>
                <p className="mute small no-margin">4 × 25 m con 20 s de descanso, al principio de la sesión.</p>
              </div>
            </div>
          )}
        </section>

          <section className="card">
            <h2>Historial</h2>
            <HistoryList
              empty="Aún no has apuntado natación."
              onRemove={(id) => removeItem('swims', id)}
              onEditFull={(x) => repeat(x, true)}
              items={swims.map((x) => ({
                raw: x,
                id: x.id,
                d: x.d,
                title: x.name || (x.sets?.length > 1 ? setsSummary(x.sets) : x.t) || 'Natación',
                stats: [x.m && `${nf(x.m)} m`, x.min && `${nf(x.min)} min`, pace100(x.m, x.min)],
                note: x.nota,
                extra: x.sets?.length ? (
                  <details className="swim-hist-sets">
                    <summary>{x.sets.length} series</summary>
                    <ul>
                      {x.sets.map((st, i) => (
                        <li key={i}>{setText(st)}</li>
                      ))}
                    </ul>
                    <div className="row">
                      <button type="button" className="btn small-btn ghost" onClick={() => repeat(x)}>
                        Repetir esta sesión
                      </button>
                    </div>
                  </details>
                ) : null
              }))}
            />
          </section>
      </div>
    </div>
  );
}
