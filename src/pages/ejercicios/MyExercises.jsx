import { useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { MUSCLES } from '../../data/exercises.js';
import Select from '../../components/Select.jsx';
import { allExerciseNames, mmss } from '../../lib/training.js';

const EMPTY = { n: '', m1: 'pecho', m2: '', u: 'kg', rest: '90', steps: '' };
const UNITS = [
  ['kg', 'Peso y repeticiones'],
  ['reps', 'Solo repeticiones'],
  ['s', 'Segundos'],
  ['m', 'Metros']
];

export default function MyExercises() {
  const { state, setState, notify } = useStore();
  const [form, setForm] = useState(EMPTY);
  const [confirm, setConfirm] = useState(null);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function submit(e) {
    e.preventDefault();
    const n = form.n.trim();
    if (!n) return notify('Ponle un nombre');
    if (allExerciseNames().some((x) => x.toLowerCase() === n.toLowerCase())) return notify('Ya existe un ejercicio con ese nombre');
    const exercise = {
      n,
      m: [form.m1, form.m2].filter(Boolean),
      u: form.u,
      rest: Math.max(15, Math.min(600, parseInt(form.rest, 10) || 90)),
      steps: form.steps
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
    };
    setState((s) => ({ ...s, customExercises: [...s.customExercises, exercise] }));
    setForm(EMPTY);
    notify('Ejercicio creado');
  }

  const remove = (n) => setState((s) => ({ ...s, customExercises: s.customExercises.filter((c) => c.n !== n) }));

  return (
    <div className="grid-2">
      <section className="card">
        <h2>Crear ejercicio</h2>
        <p className="mute small">Para cualquier ejercicio o actividad que no esté en la biblioteca.</p>
        <form className="form form-grid" onSubmit={submit}>
          <label className="full">
            Nombre
            <input value={form.n} onChange={set('n')} placeholder="Por ejemplo: Hip thrust" maxLength={60} />
          </label>
          <label>
            Músculo principal
            <Select title="Músculo principal" value={form.m1} onChange={set('m1')}>
              {Object.entries(MUSCLES).map(([k, [n]]) => (
                <option key={k} value={k}>
                  {n}
                </option>
              ))}
            </Select>
          </label>
          <label>
            Secundario
            <Select title="Secundario" value={form.m2} onChange={set('m2')}>
              <option value="">Ninguno</option>
              {Object.entries(MUSCLES).map(([k, [n]]) => (
                <option key={k} value={k}>
                  {n}
                </option>
              ))}
            </Select>
          </label>
          <label>
            Se mide en
            <Select title="Se mide en" value={form.u} onChange={set('u')}>
              {UNITS.map(([k, n]) => (
                <option key={k} value={k}>
                  {n}
                </option>
              ))}
            </Select>
          </label>
          <label>
            Descanso (segundos)
            <input inputMode="numeric" value={form.rest} onChange={set('rest')} />
          </label>
          <label className="full">
            Cómo se hace (una indicación por línea, opcional)
            <textarea value={form.steps} onChange={set('steps')} placeholder={'Espalda apoyada en el banco\nEmpuja con los talones'} />
          </label>
          <button className="btn primary full">Crear ejercicio</button>
        </form>
      </section>

      <section className="card">
        <h2>Mis ejercicios</h2>
        {!state.customExercises.length && <p className="mute">Aún no has creado ejercicios.</p>}
        <ul className="history">
          {state.customExercises.map((c) => (
            <li key={c.n} className="row between">
              <div>
                <b>{c.n}</b>
                <small className="mute block">
                  {c.m.map((m) => MUSCLES[m]?.[0]).join(' · ')} · descanso {mmss(c.rest)}
                </small>
              </div>
              <button
                type="button"
                className={`btn small-btn ${confirm === c.n ? 'danger' : 'ghost'}`}
                onClick={() => (confirm === c.n ? remove(c.n) : setConfirm(c.n))}
              >
                {confirm === c.n ? '¿Borrar?' : 'Borrar'}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
