import ExerciseHistory from '../../components/ExerciseHistory.jsx';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { primeAudio } from '../../components/RestTimer.jsx';
import NumInput from '../../components/NumInput.jsx';
import { useWorkout } from '../../store/WorkoutContext.jsx';
import PushHint from './PushHint.jsx';
import { useConfirm } from '../../components/Confirm.jsx';
import ExercisePicker from '../../components/ExercisePicker.jsx';
import Elapsed from '../../components/Elapsed.jsx';
import { fmtRest, isRecordSet, makeExercise, nextPending, restOf, routineOf, setRecord, toggleSetIn } from '../../lib/workout.js';
import Icon from '../../components/Icon.jsx';
import ExerciseFigure from '../../components/ExerciseFigure.jsx';
import { useGuide } from '../../components/Guide.jsx';
import { useStore } from '../../store/StoreContext.jsx';
import { routine } from '../../lib/plan.js';
import { formatShort } from '../../lib/dates.js';
import { bestExercise, e1rm, exInfo, lastExercise, nf, repRange } from '../../lib/training.js';

const UNIT_LABEL = { kg: 'reps', reps: 'reps', s: 'seg', m: 'metros' };

/* Notificación «Entrenamiento finalizado» con el resumen (si los avisos están permitidos) */
function finishedNotice(draft, ex, records) {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted' || !navigator.serviceWorker) return;
    const min = Math.max(1, Math.round((Date.now() - draft.start) / 60000));
    const kg = Math.round(ex.reduce((a, x) => a + x.sets.reduce((b, s) => b + (s.kg || 0) * s.r, 0), 0));
    const sets = ex.reduce((a, x) => a + x.sets.length, 0);
    const parts = [`${min} min`, `${sets} series`, kg ? `${kg.toLocaleString('es-ES')} kg` : null, records.length ? `${records.length} ${records.length === 1 ? 'récord' : 'récords'}` : null].filter(Boolean);
    navigator.serviceWorker.ready
      .then((reg) => {
        reg.getNotifications?.({ tag: 'kynetia-live' }).then((list) => list.forEach((n) => n.close()));
        return reg.showNotification('Entrenamiento finalizado', {
          body: `${draft.rn || 'Sesión'} · ${parts.join(' · ')}`,
          tag: 'kynetia-done',
          icon: '/icons/icon-192.png',
          badge: '/icons/icon-192.png',
          data: { url: '/#entreno' }
        });
      })
      .catch(() => {});
  } catch {
    /* sin notificaciones */
  }
}

export default function Workout() {
  const { draft, setDraft, counts } = useWorkout();
  const { state, addItem, notify, updateSettings } = useStore();
  const { open } = useGuide();
  const ask = useConfirm();
  const [picker, setPicker] = useState(false);
  const [history, setHistory] = useState(null);
  const [pr, setPr] = useState(null);

  // Sin cobertura en el gimnasio: se avisa al empezar de que todo se guarda en el móvil
  useEffect(() => {
    if (!draft?.start || Date.now() - draft.start > 5000) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) notify('Sin conexión: el entreno se guarda en el móvil y se sube solo cuando vuelva la cobertura');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft?.start]);

  // El aviso de récord se va solo a los 4,5 s
  useEffect(() => {
    if (!pr) return undefined;
    const t = setTimeout(() => setPr(null), 4500);
    return () => clearTimeout(t);
  }, [pr]);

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

  const { total, done } = counts;
  const pending = nextPending(draft);
  const title = routineOf(draft.rut, state.customRoutines).n;

  /* Actualiza la sesión de forma inmutable */
  const edit = (fn) =>
    setDraft((d) => {
      const copy = structuredClone(d);
      fn(copy);
      return copy;
    });

  function toggleSet(i, j) {
    primeAudio(); // deja listo el pitido del final del descanso
    const s = draft.ex[i]?.sets[j];
    // Al marcar (no al desmarcar) una serie que supera tu mejor marca: aviso de récord al momento
    const rec = s && !s.ok ? setRecord(state.workouts, draft, i, j) : null;
    setDraft((d) => toggleSetIn(d, i, j));
    if (rec) {
      setPr({ ...rec, key: Date.now() });
      try {
        navigator.vibrate?.([40, 60, 90]);
      } catch {
        /* sin vibración */
      }
    }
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
    notify(records.length ? `Sesión guardada. Récord en ${records.slice(0, 2).join(' y ')}` : 'Sesión guardada');
    finishedNotice(draft, ex, records);
    // Confirmación de que ha llegado a tu cuenta (o de que se subirá al volver la conexión)
    window.dispatchEvent(new Event('kynetia-await-upload'));
  }

  function addExercise(n) {
    edit((d) => d.ex.push(makeExercise(n, '', 3, state.workouts, state.settings?.restPrefs?.[n])));
    setPicker(false);
    notify(`Añadido: ${n}`);
  }

  return (
    <>
      {pr &&
        createPortal(
          <div className="pr-toast" key={pr.key} role="status" onClick={() => setPr(null)}>
            <span className="pr-ico">
              <Icon name="trofeo" size={22} />
            </span>
            <span className="grow">
              <small>Nuevo récord</small>
              <b>{pr.n}</b>
              <span>
                {nf(pr.kg)} kg × {pr.r} <i>antes {nf(pr.prev.kg)} kg × {pr.prev.r}</i>
              </span>
            </span>
            <span className="pr-rays" aria-hidden="true" />
          </div>,
          document.body
        )}
      <div className="workout-bar" role="status">
        <div className="grow">
          <b>{title}</b>
          <small>{pending ? `Ahora: ${draft.ex[pending.i].n} · serie ${pending.j + 1}` : '¡Todas las series hechas!'}</small>
        </div>
        <div className="workout-stat">
          <Elapsed start={draft.start} />
          <small>
            {done}/{total} series
          </small>
        </div>
        <i className="workout-bar-fill" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
      </div>

      <section className="card workout-meta">
        <p className="eyebrow">{draft.rut === 'L' ? 'Sesión libre' : routine(draft.rut) ? `Rutina ${draft.rut}` : 'Rutina propia'}</p>
        {draft.lighter && <p className="advice tone-up small">Hoy vas cansado: una serie menos en cada ejercicio. Mejor entrenar algo más suave que saltarte el día.</p>}
        <label className="date-field">
          Fecha
          <input type="date" value={draft.d} onChange={(e) => edit((d) => (d.d = e.target.value))} />
        </label>
        <PushHint />
      </section>

      {draft.ex.map((x, i) => {
        const info = exInfo(x.n);
        const last = lastExercise(state.workouts, x.n, draft.d);
        const range = repRange(x.reps);
        return (
          <section key={`${x.n}-${i}`} className={`card exercise ${pending?.i === i ? 'current' : ''} ${x.sets.every((q) => q.ok) ? 'done' : ''}`}>
            <div className="ex-head">
              <button type="button" className="ex-thumb" onClick={() => open(x.n)} aria-label={`Ver técnica de ${x.n}`}>
                <ExerciseFigure name={x.n} />
              </button>
              <div className="grow">
                <h3>{x.n}</h3>
                {x.target && <small className="mute">{x.target}</small>}
              </div>
              <RestControl
                secs={restOf(x)}
                onChange={(secs) => {
                  edit((d) => (d.ex[i].rest = secs));
                  // Se recuerda para la próxima vez que hagas este ejercicio
                  updateSettings({ restPrefs: { ...(state.settings?.restPrefs || {}), [x.n]: secs } });
                }}
              />
            </div>
            <div className="ex-chips">
              <button type="button" className="chip-btn" onClick={() => open(x.n)}>
                Cómo se hace
              </button>
              <button type="button" className={`chip-btn ${history === i ? 'on' : ''}`} aria-expanded={history === i} onClick={() => setHistory(history === i ? null : i)}>
                Mi progreso
              </button>
            </div>
            {x.sg?.text && <p className={`suggest ${x.sg.up ? 'up' : ''}`}>{x.sg.text}</p>}
            {last && (
              <small className="mute block last-time">
                Última vez ({formatShort(last.d)}): {last.sets.map((q) => (info.unit === 'kg' ? `${nf(q.kg)}×${q.r}` : q.r)).join(' · ')}
              </small>
            )}
            {history === i && <ExerciseHistory workouts={state.workouts} name={x.n} />}

            <div className="sets">
              <div className="set head">
                <span>Serie</span>
                <span>{info.unit === 'kg' ? 'kg' : '—'}</span>
                <span>{UNIT_LABEL[info.unit]}</span>
                <span />
              </div>
              {x.sets.map((s, j) => (
                <div key={j} className={`set ${s.ok ? 'ok' : ''} ${pending?.i === i && pending?.j === j ? 'next' : ''} ${isRecordSet(state.workouts, x, s) ? 'pr' : ''}`}>
                  <span className="set-n">{isRecordSet(state.workouts, x, s) ? <Icon name="trofeo" size={14} /> : j + 1}</span>
                  <NumInput
                    aria-label={`Peso serie ${j + 1}`}
                    placeholder={info.unit === 'kg' ? 'kg' : '—'}
                    disabled={info.unit !== 'kg'}
                    value={s.kg}
                    onChange={(n) => edit((d) => (d.ex[i].sets[j].kg = n))}
                  />
                  <NumInput
                    decimals={false}
                    aria-label={`Repeticiones serie ${j + 1}`}
                    placeholder={range ? String(range[1]) : ''}
                    value={s.r}
                    onChange={(n) => edit((d) => (d.ex[i].sets[j].r = n))}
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
        <button type="button" className="add-ex-btn" onClick={() => setPicker(true)}>
          <span>+</span> Añadir ejercicio
        </button>
        {picker && <ExercisePicker exclude={draft.ex.map((x) => x.n)} onPick={addExercise} onClose={() => setPicker(false)} />}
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
            className="btn danger-outline"
            onClick={async () => {
              const ok = await ask({
                title: '¿Descartar este entreno?',
                text: `Se pierde la sesión de ${title} que llevas (${done} de ${total} series). Si la empezaste por error, descártala y empieza la de hoy.`,
                ok: 'Descartar',
                danger: true
              });
              if (ok) {
                setDraft(null);
                notify('Entreno descartado');
              }
            }}
          >
            Descartar
          </button>
        </div>
      </section>

    </>
  );
}

/* Descanso de un ejercicio: se cambia en pasos de 15 s (10 s – 10 min) */
const REST_STEPS = [15, 30, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240, 300, 360, 420, 480, 600];
function RestControl({ secs, onChange }) {
  const down = [...REST_STEPS].reverse().find((x) => x < secs) ?? secs;
  const up = REST_STEPS.find((x) => x > secs) ?? secs;
  return (
    <div className="rest-ctl" role="group" aria-label={`Descanso: ${fmtRest(secs)}`}>
      <button type="button" aria-label="Menos descanso" disabled={down === secs} onClick={() => onChange(down)}>
        −
      </button>
      <span>
        <small>Descanso</small>
        <b>{fmtRest(secs)}</b>
      </span>
      <button type="button" aria-label="Más descanso" disabled={up === secs} onClick={() => onChange(up)}>
        +
      </button>
    </div>
  );
}
