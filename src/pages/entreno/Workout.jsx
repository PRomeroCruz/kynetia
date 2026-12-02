import ExerciseHistory from '../../components/ExerciseHistory.jsx';
import { useEffect, useState } from 'react';
import RestTimer from '../../components/RestTimer.jsx';
import Elapsed from '../../components/Elapsed.jsx';
import { makeExercise, routineOf } from '../../lib/workout.js';
import ExerciseFigure from '../../components/ExerciseFigure.jsx';
import { useGuide } from '../../components/Guide.jsx';
import { useStore } from '../../store/StoreContext.jsx';
import { routine } from '../../lib/plan.js';
import { formatShort } from '../../lib/dates.js';
import { allExerciseNames, bestExercise, e1rm, exInfo, lastExercise, nf, repRange, toNum } from '../../lib/training.js';

const UNIT_LABEL = { kg: 'reps', reps: 'reps', s: 'seg', m: 'metros' };

export default function Workout({ draft, setDraft }) {
  const { state, addItem, notify } = useStore();
  const { open } = useGuide();
  const [rest, setRest] = useState(null);
  const [newEx, setNewEx] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [history, setHistory] = useState(null);

  // Mantiene la pantalla encendida mientras entrenas (si el navegador lo permite)
  useEffect(() => {
    let lock = null;
    const ask = async () => {
      try {
        if ('wakeLock' in navigator && document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen');
      } catch {
        lock = null;
      }
    };
    ask();
    document.addEventListener('visibilitychange', ask);
    return () => {
      document.removeEventListener('visibilitychange', ask);
      lock?.release?.().catch(() => {});
    };
  }, []);

  const total = draft.ex.reduce((a, x) => a + x.sets.length, 0);
  const done = draft.ex.reduce((a, x) => a + x.sets.filter((s) => s.ok).length, 0);
  const title = routineOf(draft.rut, state.customRoutines).n;

  /* Actualiza la sesión de forma inmutable */
  const edit = (fn) =>
    setDraft((d) => {
      const copy = structuredClone(d);
      fn(copy);
      return copy;
    });

  function toggleSet(i, j) {
    const ex = draft.ex[i];
    const set = ex.sets[j];
    edit((d) => {
      const s = d.ex[i].sets[j];
      s.ok = !s.ok;
      if (s.ok && !s.r) {
        const range = repRange(ex.reps);
        if (range) s.r = range[1];
      }
    });
    if (!set.ok) setRest({ end: Date.now() + exInfo(ex.n).rest * 1000, total: exInfo(ex.n).rest, name: ex.n });
  }

  function finish() {
    const ex = draft.ex
      .map((x) => ({ n: x.n, sets: x.sets.filter((s) => s.r > 0).map((s) => ({ kg: s.kg || 0, r: s.r })) }))
      .filter((x) => x.sets.length);
    if (!ex.length) {
      notify('Apunta al menos una serie con repeticiones');
      return;
    }
    // Récords: mejor 1RM estimado que el máximo anterior
    const records = ex
      .filter((x) => exInfo(x.n).unit === 'kg')
      .filter((x) => {
        const prev = bestExercise(state.workouts, x.n);
        return prev && Math.max(...x.sets.map((s) => e1rm(s.kg, s.r))) > prev.v;
      })
      .map((x) => x.n);
    addItem('workouts', {
      d: draft.d,
      ts: Date.now(),
      rut: draft.rut,
      rn: draft.rn || routineOf(draft.rut, state.customRoutines).n,
      ex,
      nota: draft.nota,
      dur: Math.round((Date.now() - draft.start) / 1000)
    });
    setDraft(null);
    setRest(null);
    notify(records.length ? `Sesión guardada. Récord en ${records.slice(0, 2).join(' y ')}` : 'Sesión guardada');
  }

  function addExercise(e) {
    e.preventDefault();
    const n = newEx.trim();
    if (!n) return;
    if (!allExerciseNames().includes(n)) {
      notify('Elige un ejercicio de la lista');
      return;
    }
    edit((d) => d.ex.push(makeExercise(n, '', 3, state.workouts)));
    setNewEx('');
  }

  return (
    <>
      <section className="card workout-head">
        <div className="row between">
          <div>
            <p className="eyebrow">{draft.rut === 'L' ? 'Sesión libre' : routine(draft.rut) ? `Rutina ${draft.rut}` : 'Rutina propia'}</p>
            <h2>{title}</h2>
          </div>
          <div className="workout-stat">
            <Elapsed start={draft.start} />
            <small>
              {done}/{total} series
            </small>
          </div>
        </div>
        {draft.lighter && <p className="advice tone-up small">Hoy vas cansado: una serie menos en cada ejercicio. Mejor entrenar algo más suave que saltarte el día.</p>}
        <div className="progress">
          <i style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
        </div>
        <label className="date-field">
          Fecha
          <input type="date" value={draft.d} onChange={(e) => edit((d) => (d.d = e.target.value))} />
        </label>
      </section>

      {draft.ex.map((x, i) => {
        const info = exInfo(x.n);
        const last = lastExercise(state.workouts, x.n, draft.d);
        const range = repRange(x.reps);
        return (
          <section key={`${x.n}-${i}`} className="card exercise">
            <div className="ex-head">
              <button type="button" className="ex-thumb" onClick={() => open(x.n)} aria-label={`Ver técnica de ${x.n}`}>
                <ExerciseFigure name={x.n} />
              </button>
              <div className="grow">
                <h3>{x.n}</h3>
                <small className="mute">
                  {x.target && `Objetivo ${x.target} · `}descanso {Math.floor(info.rest / 60)}:{String(info.rest % 60).padStart(2, '0')}
                </small>
                {x.sg?.text && <p className={`suggest ${x.sg.up ? 'up' : ''}`}>{x.sg.text}</p>}
                {last && (
                  <small className="mute block">
                    Última vez ({formatShort(last.d)}): {last.sets.map((s) => (info.unit === 'kg' ? `${nf(s.kg)}×${s.r}` : s.r)).join(' · ')}
                  </small>
                )}
              </div>
              <div className="ex-actions">
                <button type="button" className={`btn small-btn ${history === i ? 'on-soft' : 'ghost'}`} aria-expanded={history === i} onClick={() => setHistory(history === i ? null : i)}>
                  Progreso
                </button>
                <button type="button" className="btn small-btn ghost" onClick={() => open(x.n)}>
                  Técnica
                </button>
              </div>
            </div>
            {history === i && <ExerciseHistory workouts={state.workouts} name={x.n} />}

            <div className="sets">
              <div className="set head">
                <span>Serie</span>
                <span>{info.unit === 'kg' ? 'kg' : '—'}</span>
                <span>{UNIT_LABEL[info.unit]}</span>
                <span />
              </div>
              {x.sets.map((s, j) => (
                <div key={j} className={`set ${s.ok ? 'ok' : ''}`}>
                  <span className="set-n">{j + 1}</span>
                  <input
                    inputMode="decimal"
                    aria-label={`Peso serie ${j + 1}`}
                    placeholder={info.unit === 'kg' ? 'kg' : '—'}
                    disabled={info.unit !== 'kg'}
                    value={s.kg ?? ''}
                    onChange={(e) => edit((d) => (d.ex[i].sets[j].kg = toNum(e.target.value)))}
                  />
                  <input
                    inputMode="numeric"
                    aria-label={`Repeticiones serie ${j + 1}`}
                    placeholder={range ? String(range[1]) : ''}
                    value={s.r ?? ''}
                    onChange={(e) => edit((d) => (d.ex[i].sets[j].r = toNum(e.target.value)))}
                  />
                  <button
                    type="button"
                    className={`tick ${s.ok ? 'on' : ''}`}
                    aria-pressed={s.ok}
                    aria-label={`Marcar serie ${j + 1} como hecha`}
                    onClick={() => toggleSet(i, j)}
                  >
                    ✓
                  </button>
                </div>
              ))}
            </div>

            <div className="row">
              <button
                type="button"
                className="btn small-btn"
                onClick={() =>
                  edit((d) => {
                    const prev = d.ex[i].sets.at(-1);
                    d.ex[i].sets.push({ kg: prev?.kg ?? null, r: null, ok: false });
                  })
                }
              >
                + Serie
              </button>
              {x.sets.length > 1 && (
                <button type="button" className="btn small-btn ghost" onClick={() => edit((d) => d.ex[i].sets.pop())}>
                  − Serie
                </button>
              )}
              <button type="button" className="btn small-btn ghost push-right" onClick={() => edit((d) => d.ex.splice(i, 1))}>
                Quitar ejercicio
              </button>
            </div>
          </section>
        );
      })}

      <section className="card">
        <form className="row nowrap" onSubmit={addExercise}>
          <input list="exercise-list" placeholder="Añadir ejercicio" aria-label="Añadir ejercicio" value={newEx} onChange={(e) => setNewEx(e.target.value)} />
          <button className="btn">Añadir</button>
        </form>
        <datalist id="exercise-list">
          {allExerciseNames().map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
        <label className="form-label">
          Notas
          <textarea
            placeholder="Sensaciones, molestias…"
            value={draft.nota}
            onChange={(e) => edit((d) => (d.nota = e.target.value))}
          />
        </label>
        <div className="row">
          <button type="button" className="btn primary grow" onClick={finish}>
            Terminar y guardar
          </button>
          <button
            type="button"
            className={`btn ${confirmDiscard ? 'danger' : 'ghost'}`}
            onClick={() => (confirmDiscard ? (setDraft(null), setRest(null)) : setConfirmDiscard(true))}
          >
            {confirmDiscard ? '¿Seguro?' : 'Descartar'}
          </button>
        </div>
      </section>

      <RestTimer rest={rest} setRest={setRest} />
    </>
  );
}
