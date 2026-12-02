import { Fragment, useState } from 'react';
import { formatShort } from '../../lib/dates.js';
import NumInput from '../../components/NumInput.jsx';
import { useStore } from '../../store/StoreContext.jsx';
import Icon from '../../components/Icon.jsx';
import { allExerciseNames, e1rm, exInfo, lastExercise, nf, sessionSets, sessionVolume } from '../../lib/training.js';

const kgTxt = (n) => `${nf(Math.round(n * 10) / 10)} kg`;
const sign = (n, unit = '') => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${nf(Math.abs(Math.round(n * 10) / 10))}${unit}`;

/* Detalle completo de una sesión de gimnasio: resumen, comparación con la
   anterior de la misma rutina y cada ejercicio serie a serie */
export default function WorkoutDetail({ w, workouts }) {
  const vol = sessionVolume(w);
  const prev = workouts
    .filter((x) => x.id !== w.id && x.rut === w.rut && (x.d < w.d || (x.d === w.d && (x.ts || 0) < (w.ts || 0))))
    .sort((a, b) => (a.d < b.d ? 1 : -1))[0];
  const prevVol = prev ? sessionVolume(prev) : 0;
  const reps = w.ex.reduce((a, x) => a + x.sets.reduce((b, s) => b + (s.r || 0), 0), 0);
  let records = 0;

  const rows = w.ex.map((x) => {
    const unit = exInfo(x.n).unit;
    const best = unit === 'kg' ? Math.max(0, ...x.sets.map((s) => e1rm(s.kg, s.r))) : 0;
    const before = lastExercise(workouts.filter((q) => q.id !== w.id), x.n, w.d);
    const beforeBest = before && unit === 'kg' ? Math.max(0, ...before.sets.map((s) => e1rm(s.kg, s.r))) : 0;
    const allBefore = workouts
      .filter((q) => q.id !== w.id && q.d <= w.d)
      .flatMap((q) => q.ex.filter((e) => e.n === x.n).flatMap((e) => e.sets.map((s) => e1rm(s.kg, s.r))));
    const pr = unit === 'kg' && best > 0 && best > Math.max(0, ...allBefore);
    if (pr) records += 1;
    return { x, unit, best, before, diff: beforeBest ? best - beforeBest : null, pr };
  });

  return (
    <div className="wd">
      <div className="wd-summary">
        <div>
          <small>Duración</small>
          <b>{w.dur ? `${Math.round(w.dur / 60)} min` : '—'}</b>
        </div>
        <div>
          <small>Series</small>
          <b>{sessionSets(w)}</b>
        </div>
        <div>
          <small>Repeticiones</small>
          <b>{nf(reps)}</b>
        </div>
        <div>
          <small>Volumen</small>
          <b>{nf(Math.round(vol))} kg</b>
          {prev && prevVol > 0 && <em className={vol >= prevVol ? 'up' : 'down'}>{sign(((vol - prevVol) / prevVol) * 100, ' %')} vs {formatShort(prev.d)}</em>}
        </div>
        <div>
          <small>Récords</small>
          <b className={records ? 'wd-records' : ''}>
            {records ? (
              <>
                <Icon name="trofeo" size={18} /> {records}
              </>
            ) : (
              '—'
            )}
          </b>
        </div>
      </div>

      <div className="wd-list">
        {rows.map(({ x, unit, best, before, diff, pr }) => (
          <article key={x.n} className={`wd-ex ${pr ? 'pr' : ''}`}>
            <header>
              <b>{x.n}</b>
              <span className="wd-tags">
                {pr && <span className="wd-pr">Récord</span>}
                {unit === 'kg' && best > 0 && <span>1RM est. {kgTxt(best)}</span>}
                {diff != null && Math.abs(diff) >= 0.1 && <span className={diff > 0 ? 'up' : 'down'}>{sign(diff, ' kg')} vs la última vez</span>}
              </span>
            </header>
            <table>
              <thead>
                <tr>
                  <th>Serie</th>
                  {unit === 'kg' && <th>Peso</th>}
                  <th>{unit === 's' ? 'Segundos' : unit === 'm' ? 'Metros' : 'Reps'}</th>
                  {unit === 'kg' && <th>Volumen</th>}
                  {unit === 'kg' && <th>1RM est.</th>}
                </tr>
              </thead>
              <tbody>
                {x.sets.map((s, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    {unit === 'kg' && <td>{s.kg != null ? kgTxt(s.kg) : '—'}</td>}
                    <td>{s.r ?? '—'}</td>
                    {unit === 'kg' && <td>{s.kg && s.r ? `${nf(Math.round(s.kg * s.r))} kg` : '—'}</td>}
                    {unit === 'kg' && <td>{s.kg && s.r ? kgTxt(e1rm(s.kg, s.r)) : '—'}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
            {before && (
              <small className="mute">
                Anterior ({formatShort(before.d)}): {before.sets.map((s) => (unit === 'kg' ? `${nf(s.kg)}×${s.r}` : s.r)).join(' · ')}
              </small>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

/* Editar una sesión ya guardada: fecha, series (peso y reps), ejercicios y nota */
export function SessionEditor({ w, onClose }) {
  const { updateItem, notify } = useStore();
  const [d, setD] = useState(w.d);
  const [ex, setEx] = useState(() => w.ex.map((x) => ({ n: x.n, sets: x.sets.map((s) => ({ kg: s.kg ?? null, r: s.r ?? null })) })));
  const [nota, setNota] = useState(w.nota || '');
  const [add, setAdd] = useState('');
  const names = allExerciseNames();

  const change = (fn) =>
    setEx((list) => {
      const copy = structuredClone(list);
      fn(copy);
      return copy;
    });

  function save() {
    const clean = ex.map((x) => ({ n: x.n, sets: x.sets.filter((s) => s.r > 0).map((s) => ({ kg: s.kg || 0, r: s.r })) })).filter((x) => x.sets.length);
    if (!clean.length) return notify('Deja al menos una serie con repeticiones');
    updateItem('workouts', w.id, { d, ex: clean, nota: nota.trim() });
    notify('Sesión actualizada');
    onClose();
  }

  function addExercise(e) {
    e.preventDefault();
    const n = add.trim();
    if (!names.includes(n)) return notify('Elige un ejercicio de la lista');
    change((l) => l.push({ n, sets: [{ kg: null, r: null }] }));
    setAdd('');
  }

  return (
    <div className="wd sess-edit">
      <div className="sess-head">
        <b>Editar sesión</b>
        <label className="date-field">
          Fecha
          <input type="date" value={d} onChange={(e) => setD(e.target.value)} />
        </label>
      </div>
      <div className="sess-list">
        {ex.map((x, i) => {
          const unit = exInfo(x.n).unit;
          return (
            <article key={`${x.n}-${i}`} className="wd-ex">
              <header className="row between">
                <b>{x.n}</b>
                <button type="button" className="hist-del" aria-label={`Quitar ${x.n}`} onClick={() => change((l) => l.splice(i, 1))}>
                  <Icon name="papelera" size={16} />
                </button>
              </header>
              <div className="sess-sets">
                <span className="sess-h">Serie</span>
                <span className="sess-h">{unit === 'kg' ? 'Peso (kg)' : '—'}</span>
                <span className="sess-h">{unit === 's' ? 'Segundos' : unit === 'm' ? 'Metros' : 'Reps'}</span>
                <span />
                {x.sets.map((s, j) => (
                  <Fragment key={j}>
                    <span className="sess-n">{j + 1}</span>
                    <NumInput aria-label={`Peso serie ${j + 1}`} disabled={unit !== 'kg'} placeholder={unit === 'kg' ? 'kg' : '—'} value={s.kg} onChange={(n) => change((l) => (l[i].sets[j].kg = n))} />
                    <NumInput decimals={false} aria-label={`Repeticiones serie ${j + 1}`} value={s.r} onChange={(n) => change((l) => (l[i].sets[j].r = n))} />
                    <button type="button" className="sess-x" aria-label={`Quitar serie ${j + 1}`} onClick={() => change((l) => l[i].sets.splice(j, 1))}>
                      ×
                    </button>
                  </Fragment>
                ))}
              </div>
              <button type="button" className="btn small-btn" onClick={() => change((l) => l[i].sets.push({ ...(l[i].sets.at(-1) || { kg: null, r: null }) }))}>
                + Añadir serie
              </button>
            </article>
          );
        })}
      </div>
      <form className="row nowrap" onSubmit={addExercise}>
        <input list="exercise-list-edit" placeholder="Añadir un ejercicio que se te olvidó" value={add} onChange={(e) => setAdd(e.target.value)} />
        <button className="btn">Añadir</button>
      </form>
      <datalist id="exercise-list-edit">
        {names.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>
      <label className="form-label">
        Notas
        <textarea value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Sensaciones, molestias…" />
      </label>
      <div className="row">
        <button type="button" className="btn primary grow" onClick={save}>
          Guardar cambios
        </button>
        <button type="button" className="btn ghost" onClick={onClose}>
          Cancelar
        </button>
      </div>
    </div>
  );
}
