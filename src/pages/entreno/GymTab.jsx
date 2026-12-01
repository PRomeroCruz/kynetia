import { useState } from 'react';
import Workout from './Workout.jsx';
import { useStore } from '../../store/StoreContext.jsx';
import { useLocalState } from '../../hooks/useLocalState.js';
import { ROUTINES } from '../../data/plan.js';
import { dayPlan } from '../../lib/plan.js';
import { dowOf, formatShort, today, weekOf } from '../../lib/dates.js';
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
        </div>
      )}
      {confirmSwitch && (
        <p className="note">Tienes una sesión a medias. Pulsa otra vez la rutina para descartarla y empezar otra.</p>
      )}
      {!draft && (
        <a className="pick new-routine" href="#ejercicios" onClick={() => sessionStorage.setItem('kynetia-ex-tab', 'routines')}>
          <span className="code">+</span>
          <span className="grow">
            <b>Crear una rutina</b>
            <small>Diseña la tuya en Ejercicios → Mis rutinas</small>
          </span>
        </a>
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
                  {sessionSets(w)} series · {Math.round(sessionVolume(w)).toLocaleString('es-ES')} kg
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
