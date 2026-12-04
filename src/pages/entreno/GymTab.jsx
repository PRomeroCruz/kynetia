import { otherName } from '../../data/sports.js';
import { useState } from 'react';
import Workout from './Workout.jsx';
import Icon from '../../components/Icon.jsx';
import { useConfirm } from '../../components/Confirm.jsx';
import HistoryList from '../../components/HistoryList.jsx';
import WorkoutDetail, { SessionEditor } from './WorkoutDetail.jsx';
import { RoutineEditor } from '../ejercicios/MyRoutines.jsx';
import { DEFAULT_CONFIG } from '../../lib/generator.js';
import { DEFAULT_TEMPLATE, isDeload } from '../../lib/plan.js';
import { ROUTINES } from '../../data/plan.js';
import { useStore } from '../../store/StoreContext.jsx';
import { useWorkout } from '../../store/WorkoutContext.jsx';
import { dayPlan, planRoutines, routine } from '../../lib/plan.js';
import { DAY_NAMES, addDays, dowOf, formatShort, today, weekLabel, weekOf, weekStart } from '../../lib/dates.js';
import { sessionSets, sessionVolume } from '../../lib/training.js';
import { fmtRest, needsLighter, newDraft, restOf, routineOf } from '../../lib/workout.js';
import { useGuide } from '../../components/Guide.jsx';
import { habitOf } from '../../lib/mission.js';

export default function GymTab() {
  const { state, setState, removeItem, updateItem, addItem, notify } = useStore();
  const { open: openGuide } = useGuide();
  const [editing, setEditing] = useState(null); // código de la rutina que se edita
  const { draft, setDraft } = useWorkout();
  const ask = useConfirm();
  const plan = dayPlan(weekOf(today()), dowOf(today()));

  async function start(code) {
    if (draft && draft.rut !== code) {
      const ok = await ask({ title: '¿Cambiar de entreno?', text: `Tienes ${draft.rn} a medias. Si empiezas otra rutina, se pierde lo que llevas.`, ok: 'Empezar la otra', danger: true });
      if (!ok) return;
    }
    if (!draft || draft.rut !== code) setDraft(newDraft(code, state.workouts, state.customRoutines, habitOf(state, today()), state.settings?.restPrefs));
  }

  /* Guarda los cambios de una rutina: del plan (se copia al plan propio) o propia */
  function saveRoutine(code, r) {
    if (code === 'new') {
      addItem('customRoutines', { n: r.n, ex: r.ex });
      setEditing(null);
      return notify(`Rutina «${r.n}» creada: ya la tienes en la lista`);
    }
    const own = state.customRoutines.find((x) => x.id === code);
    if (own) updateItem('customRoutines', code, { n: r.n, ex: r.ex });
    else
      setState((s) => {
        const base = s.plan || { config: { ...DEFAULT_CONFIG }, routines: { ...ROUTINES }, template: DEFAULT_TEMPLATE, created: new Date().toISOString() };
        return { ...s, plan: { ...base, routines: { ...base.routines, [code]: { ...(base.routines[code] || {}), n: r.n, ex: r.ex } } } };
      });
    setEditing(null);
    notify('Rutina guardada: las próximas sesiones ya salen así');
  }

  async function removeRoutine(code) {
    const r = routineOf(code, state.customRoutines);
    const ok = await ask({ title: `¿Borrar «${r.n}»?`, text: 'Las sesiones que ya hiciste con ella no se borran.', ok: 'Borrar rutina', danger: true });
    if (ok) {
      removeItem('customRoutines', code);
      notify('Rutina borrada');
    }
  }

  if (editing === 'new' && !draft)
    return (
      <>
        <p className="note">Crea tu propia rutina: elige los ejercicios, las series, las repeticiones y el descanso de cada uno.</p>
        <RoutineEditor value={{ n: '', ex: [] }} onCancel={() => setEditing(null)} onSave={(x) => saveRoutine('new', x)} notify={notify} />
      </>
    );

  if (editing && !draft) {
    const r = routineOf(editing, state.customRoutines);
    return (
      <>
        <p className="note">
          Editando <b>{r.n}</b>. Cambia ejercicios, series, repeticiones o descansos; las sesiones que ya hiciste no cambian.
        </p>
        <RoutineEditor value={{ id: editing, n: r.n, ex: r.ex.map((e) => [...e]) }} onCancel={() => setEditing(null)} onSave={(x) => saveRoutine(editing, x)} notify={notify} />
      </>
    );
  }

  return (
    <>
      {draft ? (
        <Workout />
      ) : (
        <>
        <TodayCard state={state} plan={plan} onStart={start} />
        <div className="row between routines-head">
          <h3 className="section-label no-margin">Tus rutinas</h3>
          <div className="row nowrap">
            <button type="button" className="btn small-btn" onClick={() => start('L')}>
              Sesión libre
            </button>
            <button type="button" className="btn small-btn primary" onClick={() => setEditing('new')}>
              + Crear rutina
            </button>
          </div>
        </div>
        <div className="routine-list">
          {[...Object.keys(planRoutines()), ...state.customRoutines.map((r) => r.id)].map((code) => {
            const r = routineOf(code, state.customRoutines);
            const isToday = plan.gym === code;
            const own = !routine(code);
            return (
              <details key={code} className={`routine-card ${isToday ? 'today' : ''}`} open={isToday}>
                <summary>
                  <span className="code">{own ? '★' : code}</span>
                  <span className="grow">
                    <b>{r.n}</b>
                    <small>
                      {r.ex.length} ejercicios · {r.ex.reduce((a, e) => a + (Number(e[1]) || 0), 0)} series{own ? ' · tuya' : ''}
                      {isToday ? ' · toca hoy' : ''}
                    </small>
                  </span>
                  <span className="routine-chev" aria-hidden="true">
                    <Icon name="abajo" size={16} />
                  </span>
                </summary>
                <ol className="routine-ex">
                  {r.ex.map(([name, sets, reps, rest], i) => (
                    <li key={`${name}${i}`}>
                      <button type="button" className="link-text" onClick={() => openGuide(name)}>
                        {name}
                      </button>
                      <span className="num">
                        {sets} × {reps}
                      </span>
                      <small className="mute">{fmtRest(restOf({ n: name, rest }, state.settings?.restPrefs))}</small>
                    </li>
                  ))}
                  {!r.ex.length && <li className="mute">Sin ejercicios todavía.</li>}
                </ol>
                <div className="routine-actions">
                  <button type="button" className="btn small-btn primary" onClick={() => start(code)}>
                    Empezar
                  </button>
                  <button type="button" className="btn small-btn" onClick={() => setEditing(code)}>
                    <Icon name="lapiz" size={14} /> Editar
                  </button>
                  {own && (
                    <button type="button" className="btn small-btn ghost" onClick={() => removeRoutine(code)}>
                      <Icon name="papelera" size={14} /> Borrar
                    </button>
                  )}
                </div>
              </details>
            );
          })}
        </div>
        </>
      )}
      {!draft && <History workouts={state.workouts} customRoutines={state.customRoutines} onDelete={(id) => removeItem('workouts', id)} />}
    </>
  );
}

function History({ workouts, customRoutines, onDelete }) {
  const [open, setOpen] = useState(null);
  const [edit, setEdit] = useState(null);
  const list = [...workouts].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : (b.ts || 0) - (a.ts || 0)));

  return (
    <section className="card">
      <h2>Historial</h2>
      <HistoryList
        empty="Aún no hay sesiones. Elige una rutina para empezar."
        onRemove={onDelete}
        items={list.map((w) => ({
          id: w.id,
          d: w.d,
          title: `${routine(w.rut) ? `${w.rut} · ` : ''}${w.rn || routineOf(w.rut, customRoutines).n}`,
          stats: [
            `${sessionSets(w)} ${sessionSets(w) === 1 ? 'serie' : 'series'}`,
            `${Math.round(sessionVolume(w)).toLocaleString('es-ES')} kg`,
            w.dur && `${Math.round(w.dur / 60)} min`
          ],
          note: w.nota,
          extra: (
            <div className="row hist-btns">
              <button type="button" className={`chip-btn hist-toggle ${open === w.id ? 'on' : ''}`} aria-expanded={open === w.id} onClick={() => { setOpen(open === w.id ? null : w.id); setEdit(null); }}>
                {open === w.id ? 'Ocultar detalles' : 'Ver detalles'}
              </button>
              <button type="button" className={`chip-btn hist-toggle ${edit === w.id ? 'on' : ''}`} aria-pressed={edit === w.id} onClick={() => { setEdit(edit === w.id ? null : w.id); setOpen(null); }}>
                {edit === w.id ? 'Cerrar edición' : 'Editar sesión'}
              </button>
            </div>
          ),
          detail:
            edit === w.id ? (
              <SessionEditor w={w} onClose={() => setEdit(null)} />
            ) : open === w.id ? (
              <WorkoutDetail w={w} workouts={workouts} onEdit={() => setEdit(w.id)} />
            ) : null
        }))}
      />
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
    // Una etiqueta de texto por deporte del día (cada uno con su color)
    const marks = [
      p.gym && ['gym', `Gimnasio ${p.gym}`],
      p.run && p.run !== 'Descanso' && p.run !== '—' && ['run', 'Carrera'],
      p.bike && ['bike', 'Bici'],
      p.swim && ['swim', 'Natación'],
      p.other && ['other', otherName(p.otherKey)]
    ].filter(Boolean);
    return { name, day, gym: p.gym, marks, moved: p.moved, done: state.workouts.some((w) => w.d === day), isToday: day === d };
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
    const sets = r.ex.reduce((a, x) => a + x[1], 0) - (isDeload(week) || lighter ? r.ex.length : 0);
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
          {isDeload(week) && <span className="gold">Semana de descarga</span>}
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
    <section className="card today-card stacked">
      <div className="today-main">{body}</div>
      <div className="week-strip" role="img" aria-label={`Esta semana: ${doneWeek} de ${planned} sesiones`}>
        <div className="row between">
          <b>{weekLabel(week) || 'Esta semana'}</b>
          {planned > 0 && (
            <span className="mute small">
              {doneWeek} de {planned} de gimnasio
            </span>
          )}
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
                <span className="strip-head">
                  <small>{x.name}</small>
                  <b>{Number(x.day.slice(8))}</b>
                  {x.done && <em className="strip-ok">Hecho</em>}
                </span>
                <span className="strip-tags">
                  {x.marks.length ? (
                    x.marks.map(([k, n]) => (
                      <i key={k} className={`strip-tag t-${k}`}>
                        {n}
                      </i>
                    ))
                  ) : (
                    <i className="strip-tag t-rest">Descanso</i>
                  )}
                </span>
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
