import { useEffect, useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { DEADLINES, GOAL_GROUPS, GOAL_TYPES, MEASURE_NAMES, RUN_DISTANCES, SWIM_DISTANCES, goalFormat, goalName, goalProgress, makeGoal, sameGoal, suggestedGoals } from '../../lib/progress.js';
import { STATIONS } from '../../data/hyrox.js';
import { allExerciseNames, exInfo, parseTime, toNum } from '../../lib/training.js';
import { EVENT, HYROX_DATE, diffDays, formatShort, today } from '../../lib/dates.js';
import CenterPicker from '../../components/CenterPicker.jsx';
import Select from '../../components/Select.jsx';
import { uid } from '../../lib/id.js';

const EMPTY = { type: 'peso', ex: 'Press banca en Smith', km: 5, m: 1500, st: 'ski', measure: 'brazo', target: '', due: 'hyrox', date: '' };
const horizons = () => [
  ['ahora', 'Ahora', 'Próximas 8 semanas'],
  ['hyrox', EVENT.real ? EVENT.nombre : 'Fin del ciclo', `Hasta el ${formatShort(HYROX_DATE)}`],
  ['verano', 'Después', 'Verano 2027']
];

export default function Goals() {
  const { state, setState, removeItem, notify } = useStore();
  const [form, setForm] = useState(EMPTY);
  const [mode, setMode] = useState(null); // null | 'new' | 'suggest'
  const [horizon, setHorizon] = useState('ahora');
  const goals = state.goals || [];
  const type = GOAL_TYPES[form.type];
  const lifts = allExerciseNames().filter((n) => exInfo(n).unit === 'kg');
  const sugg = suggestedGoals(state);
  const HORIZONS_LIST = horizons();

  // Desde el buscador (Ctrl + K) se puede abrir directamente la lista de sugeridos
  useEffect(() => {
    if (sessionStorage.getItem('kynetia-goals') === 'suggest') {
      sessionStorage.removeItem('kynetia-goals');
      setMode('suggest');
      setTimeout(() => document.getElementById('goals')?.scrollIntoView({ behavior: 'smooth' }), 200);
    }
  }, []);

  const has = (g) => goals.some((x) => sameGoal(x, g));
  const add = (list, dueKey) => {
    const fresh = list.filter((g) => !has(g)).map((g) => ({ id: uid(), ...makeGoal(state, { ...g, dueKey }) }));
    if (!fresh.length) return notify('Ya los tienes todos');
    setState((s) => ({ ...s, goals: [...(s.goals || []), ...fresh] }));
    notify(fresh.length === 1 ? `Objetivo añadido: ${fresh[0].n}` : `${fresh.length} objetivos añadidos`);
  };

  function onAdd(e) {
    e.preventDefault();
    const target = type.time ? parseTime(form.target) : toNum(form.target);
    if (!target || target <= 0) return notify(type.time ? 'Pon el tiempo así: 27:00' : 'Pon la meta');
    const g = { type: form.type, target };
    if (form.type === 'ejercicio') g.ex = form.ex;
    if (form.type === 'tiempo') g.km = Number(form.km);
    if (form.type === 'nadoTiempo') g.m = Number(form.m);
    if (form.type === 'estacion') g.st = form.st;
    if (form.type === 'medida') g.measure = form.measure;
    if (has(g)) return notify('Ya tienes ese objetivo');
    add([g], form.due === 'fecha' ? form.date : form.due);
    setForm({ ...EMPTY, type: form.type });
    setMode(null);
  }

  const sorted = [...goals].sort((a, b) => {
    const pa = goalProgress(state, a).done;
    const pb = goalProgress(state, b).done;
    if (pa !== pb) return pa ? 1 : -1;
    return (a.due || '9999') < (b.due || '9999') ? -1 : 1;
  });

  return (
    <section className="card" id="goals">
      <div className="row between">
        <div>
          <h2 className="no-margin">Objetivos</h2>
          <p className="mute small no-margin">
            {goals.length ? `${goals.filter((g) => goalProgress(state, g).done).length} de ${goals.length} cumplidos` : 'Metas concretas con fecha: así sabes cuánto te falta.'}
          </p>
        </div>
        <div className="row">
          <button type="button" className={`btn small-btn ${mode === 'suggest' ? 'on-soft' : ''}`} onClick={() => setMode(mode === 'suggest' ? null : 'suggest')}>
            Sugeridos
          </button>
          <button type="button" className={`btn small-btn ${mode === 'new' ? 'ghost' : 'primary'}`} onClick={() => setMode(mode === 'new' ? null : 'new')}>
            {mode === 'new' ? 'Cancelar' : 'Nuevo objetivo'}
          </button>
        </div>
      </div>

      {mode === 'suggest' && (
        <div className="suggest-goals">
          <div className="tabs tabs-sm" role="tablist" aria-label="Plazo">
            {HORIZONS_LIST.map(([id, l, hint]) => (
              <button key={id} type="button" role="tab" aria-selected={horizon === id} className={horizon === id ? 'on' : ''} onClick={() => setHorizon(id)} title={hint}>
                {l}
              </button>
            ))}
          </div>
          <ul className="sugg-list">
            {sugg[horizon].map((g) => {
              const added = has(g);
              return (
                <li key={goalName(g)}>
                  <span className="grow">
                    <b>{goalName(g)}</b>
                    <small className="mute block">{g.why || GOAL_TYPES[g.type].label}</small>
                  </span>
                  <button type="button" className={`btn small-btn ${added ? 'ok' : ''}`} disabled={added} onClick={() => add([g], horizon)}>
                    {added ? 'Añadido' : '+ Añadir'}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="row between">
            <small className="mute">Hechos para ti: tu objetivo, tu prueba, tu plan y tus marcas de ahora. Fecha límite: {HORIZONS_LIST.find((h) => h[0] === horizon)[2].toLowerCase()}.</small>
            <button type="button" className="btn primary small-btn" onClick={() => add(sugg[horizon], horizon)}>
              Añadir todos
            </button>
          </div>
        </div>
      )}

      {mode === 'new' && (
        <form className="form form-grid goal-form" onSubmit={onAdd}>
          <label>
            Tipo
            <Select title="Tipo" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value, target: '' })}>
              {GOAL_GROUPS.map(([group, ids]) => (
                <optgroup key={group} label={group}>
                  {ids.map((id) => (
                    <option key={id} value={id}>
                      {GOAL_TYPES[id].label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>
          </label>
          {form.type === 'ejercicio' && (
            <div className="field-like">
              <span>Ejercicio</span>
              <CenterPicker list value={form.ex} options={lifts.map((n) => [n, n])} onChange={(v) => setForm({ ...form, ex: v })} label="Ejercicio" title="Elige el ejercicio" />
            </div>
          )}
          {form.type === 'tiempo' && (
            <label>
              Distancia
              <Select title="Distancia" value={form.km} onChange={(e) => setForm({ ...form, km: e.target.value })}>
                {RUN_DISTANCES.map((k) => (
                  <option key={k} value={k}>
                    {String(k).replace('.', ',')} km
                  </option>
                ))}
              </Select>
            </label>
          )}
          {form.type === 'nadoTiempo' && (
            <label>
              Distancia
              <Select title="Distancia" value={form.m} onChange={(e) => setForm({ ...form, m: e.target.value })}>
                {SWIM_DISTANCES.map((m) => (
                  <option key={m} value={m}>
                    {m.toLocaleString('es-ES')} m
                  </option>
                ))}
              </Select>
            </label>
          )}
          {form.type === 'estacion' && (
            <label>
              Estación
              <Select title="Estación" value={form.st} onChange={(e) => setForm({ ...form, st: e.target.value })}>
                {STATIONS.map(([id, n]) => (
                  <option key={id} value={id}>
                    {n}
                  </option>
                ))}
              </Select>
            </label>
          )}
          {form.type === 'medida' && (
            <label>
              Medida
              <Select title="Medida" value={form.measure} onChange={(e) => setForm({ ...form, measure: e.target.value })}>
                {Object.entries(MEASURE_NAMES).map(([id, n]) => (
                  <option key={id} value={id}>
                    {n}
                  </option>
                ))}
              </Select>
            </label>
          )}
          <label>
            Meta {type.time ? '(tiempo)' : `(${type.unit})`}
            <input inputMode={type.time ? 'text' : 'decimal'} placeholder={type.hint} value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} />
          </label>
          <label>
            Fecha límite
            <Select title="Fecha límite" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })}>
              {Object.entries(DEADLINES).map(([id, l]) => (
                <option key={id} value={id}>
                  {l}
                </option>
              ))}
              <option value="fecha">Elegir fecha…</option>
            </Select>
          </label>
          {form.due === 'fecha' && (
            <label>
              Fecha
              <input type="date" min={today()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </label>
          )}
          <button className="btn primary full">Crear objetivo</button>
        </form>
      )}

      {!goals.length && !mode && (
        <div className="goals-empty">
          <p className="mute">Aún no tienes objetivos. Lo más rápido: elige unos cuantos de los sugeridos.</p>
          <button type="button" className="btn primary" onClick={() => setMode('suggest')}>
            Ver objetivos sugeridos
          </button>
        </div>
      )}

      <ul className="goals">
        {sorted.map((g) => {
          const p = goalProgress(state, g);
          const left = g.due ? diffDays(today(), g.due) : null;
          return (
            <li key={g.id} className={p.done ? 'done' : left != null && left < 0 ? 'late' : ''}>
              <div className="row between">
                <b>{g.n}</b>
                <button type="button" className="btn ghost small-btn" onClick={() => removeItem('goals', g.id)} aria-label={`Borrar objetivo ${g.n}`}>
                  Borrar
                </button>
              </div>
              <div className="meter-track">
                <i style={{ width: `${Math.max(2, p.pct * 100)}%` }} />
              </div>
              <div className="goal-foot">
                <small className="mute">
                  {p.done ? '¡Cumplido! · ' : ''}
                  Ahora {goalFormat(g, p.now)}
                  {g.start != null && !p.done ? ` · empezaste en ${goalFormat(g, g.start)}` : ''}
                </small>
                {g.due && !p.done && (
                  <small className={`goal-due ${left < 0 ? 'late' : left <= 14 ? 'soon' : ''}`}>
                    {left < 0 ? `Venció el ${formatShort(g.due)}` : left === 0 ? 'Vence hoy' : `Quedan ${left} días`}
                  </small>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
