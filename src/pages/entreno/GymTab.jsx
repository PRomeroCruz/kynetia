import { useState } from 'react';
import Workout from './Workout.jsx';
import { useStore } from '../../store/StoreContext.jsx';
import { useLocalState } from '../../hooks/useLocalState.js';
import { dayPlan, planRoutines, routine } from '../../lib/plan.js';
import { DAY_NAMES, addDays, dowOf, formatShort, today, weekOf, weekStart } from '../../lib/dates.js';
import { DELOAD } from '../../data/plan.js';
import { exInfo, nf, sessionSets, sessionVolume } from '../../lib/training.js';
import { needsLighter, newDraft, routineOf } from '../../lib/workout.js';
import { habitOf } from '../../lib/mission.js';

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
    if (!draft || draft.rut !== code) setDraft(newDraft(code, state.workouts, state.customRoutines, habitOf(state, today())));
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
          {[...Object.keys(planRoutines()), ...state.customRoutines.map((r) => r.id), 'L'].map((code) => {
            const isToday = plan.gym === code;
            return (
              <button key={code} type="button" className={`pick ${isToday ? 'today' : ''}`} onClick={() => start(code)}>
                <span className="code">{code === 'L' ? '+' : routine(code) ? code : '★'}</span>
                <span className="grow">
                  <b>{routineOf(code, state.customRoutines).n}</b>
                  <small>
                    {code === 'L'
                      ? 'Elige tú los ejercicios'
                      : `${routineOf(code, state.customRoutines).ex.length} ejercicios${routine(code) ? '' : ' · propia'}`}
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
                  {formatShort(w.d)} · {routine(w.rut) ? `${w.rut} ` : ''}{w.rn || routineOf(w.rut, customRoutines).n}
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
  const { setState, notify } = useStore();
  const [pickDay, setPickDay] = useState(null);
  const d = today();
  const week = weekOf(d);
  const code = plan.gym;
  const doneToday = state.workouts.filter((w) => w.d === d);
  const from = weekStart(week);
  const days = DAY_NAMES.map((name, i) => {
    const day = addDays(from, i);
    const p = dayPlan(week, i);
    return { name, day, gym: p.gym, run: !!p.run, swim: !!p.swim, moved: p.moved, done: state.workouts.some((w) => w.d === day), isToday: day === d };
  });
  const planned = days.filter((x) => x.gym).length;
  const swapsThisWeek = days.some((x) => state.daySwaps?.[x.day]);

  /* Cambiar un día por otro: toca un día y luego el otro */
  function tapDay(x) {
    if (x.day < d || x.done) return;
    if (!pickDay) return setPickDay(x.day);
    if (pickDay === x.day) return setPickDay(null);
    const a = pickDay;
    const b = x.day;
    setState((s) => {
      const sw = { ...(s.daySwaps || {}) };
      const srcA = sw[a] || a;
      const srcB = sw[b] || b;
      sw[a] = srcB;
      sw[b] = srcA;
      [a, b].forEach((k) => sw[k] === k && delete sw[k]);
      return { ...s, daySwaps: sw };
    });
    setPickDay(null);
    notify('Días cambiados');
  }

  function resetWeek() {
    setState((s) => {
      const sw = { ...(s.daySwaps || {}) };
      days.forEach((x) => delete sw[x.day]);
      return { ...s, daySwaps: sw };
    });
    notify('Semana como en el plan');
  }
  const doneWeek = days.filter((x) => x.done).length;

  let body;
  if (doneToday.length) {
    const w = doneToday[doneToday.length - 1];
    body = (
      <>
        <p className="eyebrow">Hecho hoy</p>
        <h2 className="today-title">{w.rn || routineOf(w.rut, state.customRoutines).n}</h2>
        <p className="mute">
          {sessionSets(w)} {sessionSets(w) === 1 ? "serie" : "series"} · {Math.round(sessionVolume(w)).toLocaleString('es-ES')} kg levantados{w.dur ? ` · ${Math.round(w.dur / 60)} min` : ''}. Buen trabajo: ahora toca comer y descansar.
        </p>
      </>
    );
  } else if (code && routine(code)) {
    const r = routine(code);
    const lighter = needsLighter(habitOf(state, d));
    const sets = r.ex.reduce((a, x) => a + x[1], 0) - (DELOAD.includes(week) || lighter ? r.ex.length : 0);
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
          {lighter && <span className="gold">Hoy una serie menos: vas cansado</span>}
          {plan.moved && <span className="gold">Día cambiado</span>}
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
          {days.map((x) => {
            const locked = x.day < d || x.done;
            return (
              <button
                type="button"
                key={x.day}
                disabled={locked}
                aria-pressed={pickDay === x.day}
                title={locked ? '' : pickDay ? 'Intercambiar con este día' : 'Toca para mover este día'}
                className={`${x.done ? 'done' : ''} ${x.isToday ? 'now' : ''} ${x.gym ? '' : 'off'} ${pickDay === x.day ? 'picked' : ''} ${x.moved ? 'moved' : ''}`}
                onClick={() => tapDay(x)}
              >
                <small>{x.name}</small>
                <b>{x.done ? '✓' : x.gym || '·'}</b>
                <i className="strip-extras" aria-hidden="true">
                  {x.run && <em className="dot-run" />}
                  {x.swim && <em className="dot-swim" />}
                </i>
              </button>
            );
          })}
        </div>
        <p className="mute small strip-help">
          {pickDay ? 'Ahora toca el día con el que quieres cambiarlo.' : '¿No puedes ir un día? Toca ese día y luego otro para intercambiarlos.'}
          {swapsThisWeek && !pickDay && (
            <button type="button" className="link-btn" onClick={resetWeek}>
              {' '}
              Volver al plan
            </button>
          )}
        </p>
      </div>
    </section>
  );
}
