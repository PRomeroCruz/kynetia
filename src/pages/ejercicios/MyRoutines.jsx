import { useState } from 'react';
import ExerciseFigure from '../../components/ExerciseFigure.jsx';
import { useStore } from '../../store/StoreContext.jsx';
import { planRoutines } from '../../lib/plan.js';
import { allExerciseNames, exInfo } from '../../lib/training.js';
import { newDraft } from '../../lib/workout.js';
import ExercisePicker from '../../components/ExercisePicker.jsx';
import { useWorkout } from '../../store/WorkoutContext.jsx';

export default function MyRoutines() {
  const { state, addItem, updateItem, removeItem, notify } = useStore();
  const [editing, setEditing] = useState(null); // { id?, n, ex: [[nombre, series, reps]] }
  const [confirm, setConfirm] = useState(null);
  const { setDraft } = useWorkout();

  function startWorkout(id) {
    setDraft(newDraft(id, state.workouts, state.customRoutines, {}, state.settings?.restPrefs));
    sessionStorage.setItem('kynetia-tab', 'gym');
    window.location.hash = '#entreno';
  }

  if (editing) {
    return (
      <RoutineEditor
        value={editing}
        onCancel={() => setEditing(null)}
        onSave={(r) => {
          if (r.id) updateItem('customRoutines', r.id, { n: r.n, ex: r.ex });
          else addItem('customRoutines', { n: r.n, ex: r.ex });
          setEditing(null);
          notify('Rutina guardada');
        }}
        notify={notify}
      />
    );
  }

  return (
    <section className="card">
      <div className="row between">
        <h2>Mis rutinas</h2>
        <button type="button" className="btn primary small-btn" onClick={() => setEditing({ n: '', ex: [] })}>
          Nueva rutina
        </button>
      </div>
      <p className="mute small">Crea tus propias rutinas o parte de una del plan y cámbiala a tu gusto.</p>
      <div className="chips">
        {Object.entries(planRoutines()).map(([k, r]) => (
          <button key={k} type="button" onClick={() => setEditing({ n: `${r.n} (mía)`, ex: r.ex.map((e) => [...e]) })}>
            Copiar {k} · {r.n}
          </button>
        ))}
      </div>

      {!state.customRoutines.length && <p className="mute">Todavía no has creado ninguna rutina.</p>}
      <div className="own-routines">
        {state.customRoutines.map((r) => (
          <div key={r.id} className="own-routine">
            <ExerciseFigure name={r.ex[0]?.[0] || 'Plancha'} />
            <div className="grow">
              <b>{r.n}</b>
              <small className="mute block">
                {r.ex.length} ejercicios · {r.ex.reduce((a, e) => a + (Number(e[1]) || 0), 0)} series
              </small>
              <small className="mute block">{r.ex.map((e) => e[0]).slice(0, 4).join(', ')}{r.ex.length > 4 ? '…' : ''}</small>
            </div>
            <div className="col-btns">
              <button type="button" className="btn primary small-btn" onClick={() => startWorkout(r.id)}>
                Empezar
              </button>
              <button type="button" className="btn small-btn" onClick={() => setEditing({ id: r.id, n: r.n, ex: r.ex.map((e) => [...e]) })}>
                Editar
              </button>
              <button
                type="button"
                className={`btn small-btn ${confirm === r.id ? 'danger' : 'ghost'}`}
                onClick={() => (confirm === r.id ? removeItem('customRoutines', r.id) : setConfirm(r.id))}
              >
                {confirm === r.id ? '¿Borrar?' : 'Borrar'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function RoutineEditor({ value, onSave, onCancel, notify }) {
  const [r, setR] = useState(value);
  const [picker, setPicker] = useState(false);
  const names = allExerciseNames();

  const setEx = (i, k, v) => setR((x) => ({ ...x, ex: x.ex.map((e, j) => (j === i ? Object.assign([...e], { [k]: v }) : e)) }));
  const move = (i, d) =>
    setR((x) => {
      const ex = [...x.ex];
      [ex[i], ex[i + d]] = [ex[i + d], ex[i]];
      return { ...x, ex };
    });

  function addExercise(n) {
    const fromPlan = Object.values(planRoutines())
      .flatMap((x) => x.ex)
      .find((x) => x[0] === n);
    setR((x) => ({ ...x, ex: [...x.ex, [n, fromPlan?.[1] || 3, fromPlan?.[2] || '10']] }));
    setPicker(false);
  }


  function save() {
    const n = r.n.trim();
    if (!n) return notify('Ponle un nombre a la rutina');
    if (!r.ex.length) return notify('Añade al menos un ejercicio');
    onSave({ ...r, n, ex: r.ex.map(([name, sets, reps, rest]) => { const row = [name, Math.max(1, parseInt(sets, 10) || 1), String(reps || '10')]; const secs = Math.round(Number(String(rest || '').replace(',', '.')) || 0); return secs >= 10 && secs <= 900 ? [...row, secs] : row; }) });
  }

  return (
    <section className="card">
      <h2>{r.id ? 'Editar rutina' : 'Nueva rutina'}</h2>
      <label className="form-label">
        Nombre
        <input value={r.n} placeholder="Por ejemplo: Pierna y glúteo" onChange={(e) => setR({ ...r, n: e.target.value })} />
      </label>

      <div className="editor">
        {!r.ex.length && <p className="mute">Añade ejercicios abajo.</p>}
        {r.ex.map(([name, sets, reps, rest], i) => (
          <div key={`${name}-${i}`} className="editor-row">
            <ExerciseFigure name={name} />
            <b className="grow">{name}</b>
            <label className="mini-field">
              Series
              <input inputMode="numeric" value={sets} onChange={(e) => setEx(i, 1, e.target.value)} />
            </label>
            <label className="mini-field">
              Reps
              <input value={reps} onChange={(e) => setEx(i, 2, e.target.value)} />
            </label>
            <label className="mini-field mini-rest">
              Descanso (s)
              <input inputMode="numeric" value={rest ?? ''} placeholder={String(exInfo(name).rest)} onChange={(e) => setEx(i, 3, e.target.value)} />
            </label>
            <div className="row nowrap">
              <button type="button" className="btn small-btn ghost" aria-label="Subir" disabled={i === 0} onClick={() => move(i, -1)}>
                ↑
              </button>
              <button type="button" className="btn small-btn ghost" aria-label="Bajar" disabled={i === r.ex.length - 1} onClick={() => move(i, 1)}>
                ↓
              </button>
              <button type="button" className="btn small-btn ghost" aria-label="Quitar" onClick={() => setR({ ...r, ex: r.ex.filter((_, j) => j !== i) })}>
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>

      <button type="button" className="add-ex-btn" onClick={() => setPicker(true)}>
        <span>+</span> Añadir ejercicio
      </button>
      {picker && <ExercisePicker exclude={r.ex.map((x) => x[0])} onPick={addExercise} onClose={() => setPicker(false)} />}

      <div className="row">
        <button type="button" className="btn primary grow" onClick={save}>
          Guardar rutina
        </button>
        <button type="button" className="btn ghost" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </section>
  );
}
