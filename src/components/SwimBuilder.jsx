import { useState } from 'react';
import { useStore } from '../store/StoreContext.jsx';
import { today } from '../lib/dates.js';
import { nf, toNum } from '../lib/training.js';
import { uid } from '../lib/id.js';
import { FOCUS, SWIM_STYLES, focusWorkout, mainStyle, setsTotal } from '../lib/swim.js';
import Select from './Select.jsx';
import Icon from './Icon.jsx';

const DISTS = [25, 50, 75, 100, 150, 200, 300, 400, 500, 800, 1000, 1500, 2000];
const SIZES = [1000, 1500, 2000, 2500, 3000, 3500, 4000, 5000];
export const newSet = (p = {}) => ({ id: uid(), reps: 1, dist: 100, style: 'Crol', rest: 0, time: '', note: '', block: 'Principal', ...p });

/* Ritmo de natación: minutos por cada 100 m */
export const pace100 = (m, min) => {
  if (!m || !min) return '';
  const p = (min * 100) / m;
  const mm = Math.floor(p);
  const ss = Math.round((p - mm) * 60);
  return `${mm}:${String(ss === 60 ? 0 : ss).padStart(2, '0')} /100 m`;
};

/**
 * Apuntar natación por series: 1.000 m crol + 500 m mariposa, con descansos y tiempos.
 * Se puede empezar vacía, desde la sesión del plan, desde un enfoque (velocidad,
 * resistencia, fuerza, técnica) o desde una plantilla tuya, y guardarla como plantilla.
 */
export default function SwimBuilder({ draft, setDraft, planSets, level, hint }) {
  const { state, addItem, updateItem, updateSettings, notify } = useStore();
  const [d, setD] = useState(today());
  const [min, setMin] = useState('');
  const [nota, setNota] = useState('');
  const [tplName, setTplName] = useState('');
  const [size, setSize] = useState(() => SIZES.reduce((a, x) => (Math.abs(x - (level || 2000)) < Math.abs(a - (level || 2000)) ? x : a), 2000));
  const templates = state.settings?.swimTemplates || [];
  const sets = draft.sets;
  const total = setsTotal(sets);

  const put = (next, name = draft.name) => setDraft({ ...draft, name, sets: next });
  // Editando una sesión del historial: fecha, minutos y nota de esa sesión
  const [editKey, setEditKey] = useState(null);
  if (draft.editId && editKey !== draft.editId) {
    setEditKey(draft.editId);
    setD(draft.d || today());
    setMin(draft.min != null ? String(draft.min) : '');
    setNota(draft.nota || '');
  }
  const edit = (id, k) => (e) => put(sets.map((s) => (s.id === id ? { ...s, [k]: ['reps', 'dist', 'rest'].includes(k) ? Math.max(0, Math.round(toNum(e.target.value) || 0)) : e.target.value } : s)));
  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= sets.length) return;
    const next = [...sets];
    [next[i], next[j]] = [next[j], next[i]];
    put(next);
  };
  const fresh = (list) => list.map((s) => ({ ...s, id: uid() }));

  function save(e) {
    e.preventDefault();
    const clean = sets.filter((s) => s.reps > 0 && s.dist > 0);
    const m = setsTotal(clean);
    const mins = toNum(min);
    if (!m && !mins) return notify('Pon al menos una serie con metros, o los minutos');
    const payload = { d: d || today(), t: mainStyle(clean), m, min: mins, nota: nota.trim(), name: draft.name || '', sets: clean.map(({ id, ...s }) => s) };
    if (draft.editId) updateItem('swims', draft.editId, payload);
    else addItem('swims', payload);
    notify(`${draft.editId ? 'Sesión actualizada' : 'Natación guardada'} · ${nf(m)} m${m && mins ? ` · ${pace100(m, mins)}` : ''}`);
    setMin('');
    setNota('');
    setDraft({ name: '', sets: [newSet()] });
  }

  function saveTemplate() {
    const name = tplName.trim() || draft.name || `Mi sesión ${templates.length + 1}`;
    const clean = sets.filter((s) => s.reps > 0 && s.dist > 0).map(({ id, ...s }) => s);
    if (!clean.length) return notify('Añade alguna serie antes de guardarla');
    const rest = templates.filter((t) => t.name !== name);
    updateSettings({ swimTemplates: [...rest, { id: uid(), name, sets: clean }].slice(-12) });
    setTplName('');
    put(sets, name);
    notify(`Plantilla «${name}» guardada`);
  }

  return (
    <section className="card swim-builder" id="apuntar-natacion">
      <div className="row between">
        <h2 className="no-margin">{draft.editId ? 'Editar sesión' : 'Apuntar natación'}</h2>
        <span className="swim-total">{nf(total)} m</span>
      </div>
      <p className="mute small swim-builder-d">Apunta tu sesión por series (por ejemplo 1.000 m crol y 500 m mariposa), con descansos y tiempos. {hint}</p>

      <p className="eyebrow swim-start-label">Empezar con</p>
      <div className="chips swim-start">
        <button type="button" onClick={() => put([newSet()], '')}>
          Vacía
        </button>
        {planSets?.length > 0 && (
          <button type="button" onClick={() => put(fresh(planSets), 'Sesión del plan')}>
            La del plan
          </button>
        )}
        {Object.entries(FOCUS).map(([k, f]) => (
          <button type="button" key={k} title={f.d} className={draft.name === f.n ? 'on' : ''} onClick={() => put(focusWorkout(k, size).sets, f.n)}>
            {f.n}
          </button>
        ))}
      </div>
      <label className="swim-size">
        Metros para los enfoques
        <Select title="Metros para los enfoques" value={size} onChange={(e) => setSize(Number(e.target.value))}>
          {SIZES.map((x) => (
            <option key={x} value={x}>
              ~ {nf(x)} m
            </option>
          ))}
        </Select>
      </label>
      {templates.length > 0 && (
        <>
          <p className="eyebrow swim-start-label">Tus plantillas</p>
          <div className="chips swim-start">
            {templates.map((t) => (
              <span key={t.id} className="swim-tpl">
                <button type="button" onClick={() => put(fresh(t.sets), t.name)}>
                  {t.name} · {nf(setsTotal(t.sets))} m
                </button>
                <button type="button" className="swim-tpl-x" aria-label={`Borrar plantilla ${t.name}`} onClick={() => updateSettings({ swimTemplates: templates.filter((x) => x.id !== t.id) })}>
                  ×
                </button>
              </span>
            ))}
          </div>
        </>
      )}

      <form onSubmit={save}>
        <ol className="swim-sets">
          {sets.map((s, i) => (
            <li key={s.id}>
              <div className="swim-set-main">
                <label className="swim-reps">
                  <span>Veces</span>
                  <input inputMode="numeric" value={s.reps || ''} onChange={edit(s.id, 'reps')} aria-label="Repeticiones" />
                </label>
                <span className="swim-x">×</span>
                <label className="swim-dist">
                  <span>Metros</span>
                  <input inputMode="numeric" list="swim-dists" value={s.dist || ''} onChange={edit(s.id, 'dist')} aria-label="Metros" />
                </label>
                <label className="swim-style">
                  <span>Estilo</span>
                  <Select title="Estilo" value={s.style} onChange={edit(s.id, 'style')}>
                    {SWIM_STYLES.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </Select>
                </label>
                <label className="swim-rest">
                  <span>Desc. (s)</span>
                  <input inputMode="numeric" value={s.rest || ''} placeholder="0" onChange={edit(s.id, 'rest')} />
                </label>
                <label className="swim-time">
                  <span>Tiempo</span>
                  <input value={s.time || ''} placeholder="mm:ss" maxLength={8} onChange={edit(s.id, 'time')} />
                </label>
              </div>
              <div className="swim-set-foot">
                <input className="swim-set-note" value={s.note || ''} maxLength={80} placeholder="Nota (opcional): ritmo, material…" onChange={edit(s.id, 'note')} aria-label="Nota de la serie" />
                <small className="swim-set-sum">{nf((s.reps || 0) * (s.dist || 0))} m</small>
                  <div className="swim-set-actions">
                    <button type="button" aria-label="Subir" disabled={i === 0} onClick={() => move(i, -1)}>
                      ↑
                    </button>
                    <button type="button" aria-label="Bajar" disabled={i === sets.length - 1} onClick={() => move(i, 1)}>
                      ↓
                    </button>
                    <button type="button" aria-label="Quitar serie" disabled={sets.length === 1} onClick={() => put(sets.filter((x) => x.id !== s.id))}>
                      <Icon name="papelera" size={14} />
                    </button>
                </div>
              </div>
            </li>
          ))}
        </ol>
        <datalist id="swim-dists">
          {DISTS.map((x) => (
            <option key={x} value={x} />
          ))}
        </datalist>
        <button type="button" className="btn ghost swim-add" onClick={() => put([...sets, newSet({ style: sets[sets.length - 1]?.style || 'Crol', block: 'Principal' })])}>
          + Añadir serie
        </button>

        <div className="form form-grid swim-log">
          <label>
            Fecha
            <input type="date" value={d} onChange={(e) => setD(e.target.value)} />
          </label>
          <label>
            Minutos en total
            <input inputMode="decimal" placeholder="45" value={min} onChange={(e) => setMin(e.target.value)} />
          </label>
          <label className="full">
            Nota
            <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={120} placeholder="Cómo te has sentido…" />
          </label>
          {draft.editId && (
            <button type="button" className="btn ghost" onClick={() => setDraft({ name: '', sets: [newSet()] })}>
              Cancelar edición
            </button>
          )}
          <button className={`btn primary ${draft.editId ? '' : 'full'}`}>{draft.editId ? 'Guardar cambios' : `Guardar como hecha · ${nf(total)} m`}</button>
        </div>
      </form>

      <div className="swim-tpl-save">
        <input value={tplName} onChange={(e) => setTplName(e.target.value)} maxLength={40} placeholder={draft.name || 'Nombre de la plantilla'} aria-label="Nombre de la plantilla" />
        <button type="button" className="btn" onClick={saveTemplate}>
          Guardar como plantilla
        </button>
      </div>
    </section>
  );
}
