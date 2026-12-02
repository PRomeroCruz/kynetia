import { useState } from 'react';
import Workout from './Workout.jsx';
import { useStore } from '../../store/StoreContext.jsx';
import { useLocalState } from '../../hooks/useLocalState.js';
import { ROUTINES } from '../../data/plan.js';
import { dayPlan } from '../../lib/plan.js';
import { DAY_NAMES, addDays, dowOf, formatShort, today, weekOf, weekStart } from '../../lib/dates.js';
import { DELOAD } from '../../data/plan.js';
import { exInfo, nf, sessionSets, sessionVolume } from '../../lib/training.js';
import { newDraft, routineOf } from '../../lib/workout.js';

export default function GymTab() {
  const { state, removeItem } = useStore();
  const [draft, setDraft] = useLocalState('kynetia-draft', null);
  const [confirmSwitch, setConfirmSwitch] = useState(null);
  const plan = dayPlan(weekOf(today()), dowOf(today()));

  function start(code) {
    if (draft && draft.rut !== code && confirmSwitch !== code) {
      setConfirmSwitch(code);
      return;
    }
    setConfirmSwitch(null);
    if (!draft || draft.rut !== code) setDraft(newDraft(code, state.workouts, state.customRoutines));
  }

  return (
    <>
      {draft ? (
        <Workout draft={draft} setDraft={setDraft} />
      ) : (
        <>
        <TodayCard state={state} plan={plan} onStart={start} />
        <h3 className="section-label">Todas las rutinas</h3>
        <div className="routine-pick">
          {[...Object.keys(ROUTINES), ...state.customRoutines.map((r) => r.id), 'L'].map((code) => {
            const isToday = plan.gym === code;
            return (
              <button key={code} type="button" className={`pick ${isToday ? 'today' : ''}`} onClick={() => start(code)}>
                <span className="code">{code === 'L' ? '+' : ROUTINES[code] ? code : '★'}</span>
                <span className="grow">
                  <b>{routineOf(code, state.customRoutines).n}</b>
                  <small>
                    {code === 'L'
                      ? 'Elige tú los ejercicios'
                      : `${routineOf(code, state.customRoutines).ex.length} ejercicios${ROUTINES[code] ? '' : ' · propia'}`}
                    {isToday ? ' · toca hoy' : ''}
                  </small>
                </span>
              </button>
            );
          })}
          <a className="pick new-routine" href="#ejercicios" onClick={() => sessionStorage.setItem('kynetia-ex-tab', 'routines')}>
            <span className="code">+</span>
            <span className="grow">
              <b>Crear una rutina</b>
              <small>En Ejercicios → Mis rutinas</small>
            </span>
          </a>
        </div>
        </>
      )}
      {confirmSwitch && (
        <p className="note">Tienes una sesión a medias. Pulsa otra vez la rutina para descartarla y empezar otra.</p>
      )}
      <History workouts={state.workouts} customRoutines={state.customRoutines} onDelete={(id) => removeItem('workouts', id)} />
    </>
  );
}

function History({ workouts, customRoutines, onDelete }) {
  const [open, setOpen] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const list = [...workouts].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : (b.ts || 0) - (a.ts || 0))).slice(0, 30);

  return (
    <section className="card">
      <h2>Historial</h2>
      {!list.length && <p className="mute">Aún no hay sesiones. Elige una rutina para empezar.</p>}
      <ul className="history">
        {list.map((w) => (
          <li key={w.id}>
            <div className="row between">
              <button type="button" className="link" onClick={() => setOpen(open === w.id ? null : w.id)} aria-expanded={open === w.id}>
                <b>
                  {formatShort(w.d)} · {ROUTINES[w.rut] ? `${w.rut} ` : ''}{routineOf(w.rut, customRoutines).n}
                </b>
                <small className="mute">
                  {sessionSets(w)} {sessionSets(w) === 1 ? "serie" : "series"} · {Math.round(sessionVolume(w)).toLocaleString('es-ES')} kg
                  {w.dur ? ` · ${Math.round(w.dur / 60)} min` : ''}
                </small>
              </button>
              <button
                type="button"
                className={`btn small-btn ${confirm === w.id ? 'danger' : 'ghost'}`}
                onClick={() => (confirm === w.id ? onDelete(w.id) : setConfirm(w.id))}
              >
                {confirm === w.id ? '¿Borrar?' : 'Borrar'}
              </button>
            </div>
            {open === w.id && (
              <div className="detail">
                {w.ex.map((x) => (
                  <div key={x.n}>
                    <b>{x.n}</b>{' '}
                    <span className="mute">
                      {x.sets.map((s) => (exInfo(x.n).unit === 'kg' ? `${nf(s.kg)}×${s.r}` : s.r)).join(' · ')}
                    </span>
                  </div>
                ))}
                {w.nota && <p className="mute small">{w.nota}</p>}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* Tarjeta de lo que toca hoy y de la semana de gimnasio */
function TodayCard({ state, plan, onStart }) {
  const d = today();
  const week = weekOf(d);
  const code = plan.gym;
  const doneToday = state.workouts.filter((w) => w.d === d);
  const from = weekStart(week);
  const days = DAY_NAMES.map((name, i) => {
    const day = addDays(from, i);
    const p = dayPlan(week, i);
    return { name, day, gym: p.gym, done: state.workouts.some((w) => w.d === day), isToday: day === d };
  });
  const planned = days.filter((x) => x.gym).length;
  const doneWeek = days.filter((x) => x.done).length;

  let body;
  if (doneToday.length) {
    const w = doneToday[doneToday.length - 1];
    body = (
      <>
        <p className="eyebrow">Hecho hoy</p>
        <h2 className="today-title">{routineOf(w.rut, state.customRoutines).n}</h2>
        <p className="mute">
          {sessionSets(w)} {sessionSets(w) === 1 ? "serie" : "series"} · {Math.round(sessionVolume(w)).toLocaleString('es-ES')} kg levantados{w.dur ? ` · ${Math.round(w.dur / 60)} min` : ''}. Buen trabajo: ahora toca comer y descansar.
        </p>
      </>
    );
  } else if (code && ROUTINES[code]) {
    const r = ROUTINES[code];
    const sets = r.ex.reduce((a, x) => a + x[1], 0) - (DELOAD.includes(week) ? r.ex.length : 0);
    const last = [...state.workouts].filter((w) => w.rut === code).sort((a, b) => (a.d < b.d ? 1 : -1))[0];
    body = (
      <>
        <p className="eyebrow">Hoy toca · rutina {code}</p>
        <h2 className="today-title">{r.n}</h2>
        <div className="today-meta">
          <span>{r.ex.length} ejercicios</span>
          <span>{sets} series</span>
          <span>≈ {Math.round(sets * 2.6 + 8)} min</span>
          <span>{last ? `Última vez: ${formatShort(last.d)}` : 'Primera vez'}</span>
          {DELOAD.includes(week) && <span className="gold">Semana de descarga</span>}
        </div>
        <div className="ex-chips">
          {r.ex.map(([n]) => (
            <span key={n}>{n}</span>
          ))}
        </div>
        <button type="button" className="btn primary big-btn" onClick={() => onStart(code)}>
          Empezar entreno
        </button>
      </>
    );
  } else {
    body = (
      <>
        <p className="eyebrow">Hoy</p>
        <h2 className="today-title">Sin gimnasio</h2>
        <p className="mute">{plan.run && plan.run !== '—' ? `Toca carrera: ${plan.run}. Apúntala en la pestaña Carrera.` : 'Día de descanso: estira, camina y come bien.'}</p>
      </>
    );
  }

  return (
    <section className="card today-card">
      <div className="today-main">{body}</div>
      <div className="week-strip" aria-label={`Esta semana: ${doneWeek} de ${planned} sesiones`}>
        <div className="row between">
          <b>Semana {week >= 1 && week <= 20 ? week : ''}</b>
          <span className="mute small">
            {doneWeek} de {planned} sesiones
          </span>
        </div>
        <div className="strip-days">
          {days.map((x) => (
            <span key={x.day} className={`${x.done ? 'done' : ''} ${x.isToday ? 'now' : ''} ${x.gym ? '' : 'off'}`}>
              <small>{x.name}</small>
              <b>{x.done ? '✓' : x.gym || '·'}</b>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
