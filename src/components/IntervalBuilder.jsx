import { useState } from 'react';
import { useStore } from '../store/StoreContext.jsx';
import { today } from '../lib/dates.js';
import { nf, toNum } from '../lib/training.js';
import { uid } from '../lib/id.js';
import Select from './Select.jsx';
import Icon from './Icon.jsx';

/* =========================================================
   Sesión por bloques para carrera y bici (como la de natación):
   «10' suave + 8 × 400 m rápido (1'30" de recuperación) + 10' suave».
   Cada bloque: veces × cantidad (km, m o min), intensidad, objetivo
   (ritmo, vatios, cadencia…), recuperación y nota.
   Se puede empezar desde un enfoque o una plantilla y guardarla.
   ========================================================= */
export const INTENSITIES = ['Suave', 'Ritmo', 'Umbral', 'Rápido', 'Sprint', 'Recuperación'];

const b = (reps, amount, unit, intensity, rest = 0, target = '', note = '') => ({ id: uid(), reps, amount, unit, intensity, rest, target, note });

export const SPORT_CFG = {
  run: {
    label: 'carrera',
    store: 'runs',
    tpl: 'runTemplates',
    target: 'Ritmo (5:00/km)',
    units: ['min', 'km', 'm'],
    focus: {
      velocidad: { n: 'Velocidad', d: 'Series cortas y rápidas con recuperación completa: para bajar tu marca.', blocks: () => [b(1, 12, 'min', 'Suave', 0, '', 'calentamiento + 3 aceleraciones'), b(8, 400, 'm', 'Rápido', 90, 'ritmo de 5 km o algo más', 'recuperación andando o trotando'), b(1, 10, 'min', 'Suave', 0, '', 'vuelta a la calma')] },
      umbral: { n: 'Umbral', d: 'Bloques a ritmo «cómodamente duro»: aguantar más rápido durante más tiempo.', blocks: () => [b(1, 15, 'min', 'Suave', 0, '', 'calentamiento'), b(3, 8, 'min', 'Umbral', 120, 'ritmo de 10 km a media maratón'), b(1, 10, 'min', 'Suave', 0, '', 'vuelta a la calma')] },
      resistencia: { n: 'Resistencia', d: 'Tirada larga a ritmo de poder hablar: el motor aeróbico.', blocks: () => [b(1, 60, 'min', 'Suave', 0, 'ritmo de conversación', 'bebe cada 20 minutos')] },
      fartlek: { n: 'Fartlek', d: 'Cambios de ritmo sin parar: juega con la velocidad.', blocks: () => [b(1, 10, 'min', 'Suave', 0, '', 'calentamiento'), b(10, 1, 'min', 'Rápido', 60, '', 'la recuperación, trotando'), b(1, 10, 'min', 'Suave', 0, '', 'vuelta a la calma')] },
      cuestas: { n: 'Cuestas', d: 'Subidas cortas y fuertes: fuerza en las piernas y mejor zancada.', blocks: () => [b(1, 15, 'min', 'Suave', 0, '', 'calentamiento'), b(8, 150, 'm', 'Sprint', 90, 'en cuesta del 5-8 %', 'baja andando'), b(1, 10, 'min', 'Suave', 0, '', 'vuelta a la calma')] }
    }
  },
  bike: {
    label: 'bici',
    store: 'rides',
    tpl: 'bikeTemplates',
    target: 'Vatios, cadencia o pulso',
    units: ['min', 'km'],
    focus: {
      z2: { n: 'Rodaje Z2', d: 'Pedaleo constante y suave: base aeróbica.', blocks: () => [b(1, 90, 'min', 'Suave', 0, 'pulso zona 2 · 85-95 rpm')] },
      vo2: { n: 'Intervalos VO2', d: 'Bloques duros de pocos minutos: más potencia máxima.', blocks: () => [b(1, 15, 'min', 'Suave', 0, '', 'calentamiento'), b(5, 4, 'min', 'Rápido', 240, '110-120 % del FTP'), b(1, 10, 'min', 'Suave', 0, '', 'vuelta a la calma')] },
      sweet: { n: 'Sweet spot', d: 'Bloques largos justo por debajo del umbral: mucho rendimiento por minuto.', blocks: () => [b(1, 15, 'min', 'Suave', 0, '', 'calentamiento'), b(3, 12, 'min', 'Umbral', 300, '88-94 % del FTP'), b(1, 10, 'min', 'Suave', 0, '', 'vuelta a la calma')] },
      fuerza: { n: 'Fuerza', d: 'Desarrollos duros a cadencia baja: fuerza específica en la bici.', blocks: () => [b(1, 15, 'min', 'Suave', 0, '', 'calentamiento'), b(6, 5, 'min', 'Ritmo', 180, '55-65 rpm, sentado'), b(1, 10, 'min', 'Suave', 0, '', 'vuelta a la calma')] },
      sprints: { n: 'Sprints', d: 'Arrancadas cortas a tope: explosividad.', blocks: () => [b(1, 20, 'min', 'Suave', 0, '', 'calentamiento'), b(8, 0.5, 'min', 'Sprint', 270, 'a tope, de pie'), b(1, 15, 'min', 'Suave', 0, '', 'vuelta a la calma')] }
    }
  }
};

const newBlock = (p = {}) => ({ ...b(1, 10, 'min', 'Suave'), ...p, id: uid() });
const fmtRest = (s) => (s >= 60 ? `${Math.floor(s / 60)}'${s % 60 ? `${s % 60}"` : ''}` : `${s}"`);
const amountText = (x) => (x.unit === 'min' ? `${nf(x.amount)}'` : `${nf(x.amount)} ${x.unit}`);

/* Texto de un bloque: «8 × 400 m rápido · ritmo de 5 km (recupera 1'30")» */
export const blockText = (x) =>
  `${x.reps > 1 ? `${x.reps} × ` : ''}${amountText(x)} ${String(x.intensity).toLowerCase()}${x.target ? ` · ${x.target}` : ''}${x.note ? ` · ${x.note}` : ''}${x.rest && x.reps > 1 ? ` (recupera ${fmtRest(x.rest)})` : ''}`;

/* Totales: km y minutos aproximados (los minutos de las recuperaciones cuentan) */
export function blocksTotals(blocks = []) {
  let km = 0;
  let min = 0;
  blocks.forEach((x) => {
    const r = Number(x.reps) || 0;
    const a = Number(x.amount) || 0;
    if (x.unit === 'km') km += r * a;
    if (x.unit === 'm') km += (r * a) / 1000;
    if (x.unit === 'min') min += r * a;
    min += (Math.max(0, r - 1) * (Number(x.rest) || 0)) / 60;
  });
  return { km: Math.round(km * 100) / 100, min: Math.round(min) };
}

/* Tipo para el historial según lo más duro de la sesión */
function typeOf(sport, blocks) {
  const has = (i) => blocks.some((x) => x.intensity === i);
  if (sport === 'bike') return has('Rápido') || has('Sprint') || has('Umbral') ? 'Series' : blocksTotals(blocks).min >= 90 ? 'Salida larga' : 'Rodaje';
  if (has('Rápido') || has('Sprint')) return 'Series';
  if (has('Umbral')) return 'Tempo';
  return blocksTotals(blocks).min >= 60 ? 'Larga' : 'Suave';
}

export default function IntervalBuilder({ sport = 'run', draft, setDraft }) {
  const cfg = SPORT_CFG[sport];
  const { state, addItem, updateItem, updateSettings, notify } = useStore();
  const [d, setD] = useState(today());
  const [km, setKm] = useState('');
  const [min, setMin] = useState('');
  const [nota, setNota] = useState('');
  const [tplName, setTplName] = useState('');
  const templates = state.settings?.[cfg.tpl] || [];
  const blocks = draft.blocks;
  const tot = blocksTotals(blocks);
  const put = (next, name = draft.name) => setDraft({ ...draft, name, blocks: next });
  // Editando una sesión del historial: sus datos en el formulario
  const [editKey, setEditKey] = useState(null);
  if (draft.editId && editKey !== draft.editId) {
    setEditKey(draft.editId);
    setD(draft.d || today());
    setMin(draft.min != null ? String(draft.min) : '');
    setKm(draft.km != null ? String(draft.km) : '');
    setNota(draft.nota || '');
  }
  const edit = (id, k) => (e) => put(blocks.map((x) => (x.id === id ? { ...x, [k]: ['reps', 'amount', 'rest'].includes(k) ? Math.max(0, toNum(e.target.value) || 0) : e.target.value } : x)));
  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= blocks.length) return;
    const next = [...blocks];
    [next[i], next[j]] = [next[j], next[i]];
    put(next);
  };
  const fresh = (list) => list.map((x) => ({ ...x, id: uid() }));

  function save(e) {
    e.preventDefault();
    const clean = blocks.filter((x) => x.reps > 0 && x.amount > 0);
    const kmN = toNum(km) || tot.km || null;
    const minN = toNum(min) || tot.min || null;
    if (!kmN && !minN) return notify('Añade algún bloque o pon los km o los minutos');
    const payload = { d: d || today(), t: typeOf(sport, clean), km: kmN, min: minN, nota: nota.trim(), name: draft.name || '', sets: clean.map(({ id, ...x }) => x) };
    if (draft.editId) updateItem(cfg.store, draft.editId, payload);
    else addItem(cfg.store, payload);
    notify(draft.editId ? 'Sesión actualizada' : `Sesión de ${cfg.label} guardada`);
    setKm('');
    setMin('');
    setNota('');
    setDraft(emptyDraft());
  }

  function saveTemplate() {
    const name = tplName.trim() || draft.name || `Mi sesión ${templates.length + 1}`;
    const clean = blocks.filter((x) => x.reps > 0 && x.amount > 0).map(({ id, ...x }) => x);
    if (!clean.length) return notify('Añade algún bloque antes de guardarla');
    updateSettings({ [cfg.tpl]: [...templates.filter((t) => t.name !== name), { id: uid(), name, blocks: clean }].slice(-12) });
    setTplName('');
    put(blocks, name);
    notify(`Plantilla «${name}» guardada`);
  }

  return (
    <section className="card swim-builder interval-builder" id={`bloques-${sport}`}>
      <div className="row between">
        <h2 className="no-margin">{draft.editId ? 'Editar sesión' : 'Sesión por bloques'}</h2>
        <span className="swim-total">
          {tot.km ? `${nf(tot.km)} km · ` : ''}
          {tot.min} min
        </span>
      </div>
      <p className="mute small swim-builder-d">Crea o edita tu sesión entera: calentamiento, series con su recuperación y vuelta a la calma. Empieza desde un enfoque, una plantilla tuya o vacía.</p>

      <p className="eyebrow swim-start-label">Empezar con</p>
      <div className="chips swim-start">
        <button type="button" onClick={() => put([newBlock()], '')}>
          Vacía
        </button>
        {Object.entries(cfg.focus).map(([k, f]) => (
          <button type="button" key={k} title={f.d} className={draft.name === f.n ? 'on' : ''} onClick={() => put(f.blocks(), f.n)}>
            {f.n}
          </button>
        ))}
      </div>
      {Object.values(cfg.focus).find((f) => f.n === draft.name) && <p className="mute small swim-focus-d">{Object.values(cfg.focus).find((f) => f.n === draft.name).d}</p>}
      {templates.length > 0 && (
        <>
          <p className="eyebrow swim-start-label">Tus plantillas</p>
          <div className="chips swim-start">
            {templates.map((t) => (
              <span key={t.id} className="swim-tpl">
                <button type="button" onClick={() => put(fresh(t.blocks), t.name)}>
                  {t.name}
                </button>
                <button type="button" className="swim-tpl-x" aria-label={`Borrar plantilla ${t.name}`} onClick={() => updateSettings({ [cfg.tpl]: templates.filter((x) => x.id !== t.id) })}>
                  ×
                </button>
              </span>
            ))}
          </div>
        </>
      )}

      <form onSubmit={save}>
        <ol className="swim-sets">
          {blocks.map((x, i) => (
            <li key={x.id}>
              <div className="swim-set-main iv-main">
                <label className="swim-reps">
                  <span>Veces</span>
                  <input inputMode="numeric" value={x.reps || ''} onChange={edit(x.id, 'reps')} />
                </label>
                <span className="swim-x">×</span>
                <label className="swim-dist">
                  <span>Cantidad</span>
                  <input inputMode="decimal" value={x.amount || ''} onChange={edit(x.id, 'amount')} />
                </label>
                <label className="iv-unit">
                  <span>Unidad</span>
                  <Select title="Unidad" value={x.unit} onChange={edit(x.id, 'unit')}>
                    {cfg.units.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </Select>
                </label>
                <label className="swim-style">
                  <span>Intensidad</span>
                  <Select title="Intensidad" value={x.intensity} onChange={edit(x.id, 'intensity')}>
                    {INTENSITIES.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </Select>
                </label>
                <label className="swim-rest">
                  <span>Recup. (s)</span>
                  <input inputMode="numeric" value={x.rest || ''} placeholder="0" onChange={edit(x.id, 'rest')} />
                </label>
              </div>
              <div className="iv-target">
                <input value={x.target || ''} maxLength={60} placeholder={cfg.target} onChange={edit(x.id, 'target')} aria-label="Objetivo del bloque" />
                <input value={x.note || ''} maxLength={80} placeholder="Nota (opcional)" onChange={edit(x.id, 'note')} aria-label="Nota del bloque" />
              </div>
              <div className="swim-set-foot">
                <small className="iv-text">{blockText(x)}</small>
                <div className="swim-set-actions">
                  <button type="button" aria-label="Subir" disabled={i === 0} onClick={() => move(i, -1)}>
                    ↑
                  </button>
                  <button type="button" aria-label="Bajar" disabled={i === blocks.length - 1} onClick={() => move(i, 1)}>
                    ↓
                  </button>
                  <button type="button" aria-label="Quitar bloque" disabled={blocks.length === 1} onClick={() => put(blocks.filter((y) => y.id !== x.id))}>
                    <Icon name="papelera" size={14} />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ol>
        <button type="button" className="btn ghost swim-add" onClick={() => put([...blocks, newBlock({ intensity: 'Suave' })])}>
          + Añadir bloque
        </button>

        <div className="form form-grid swim-log">
          <label>
            Fecha
            <input type="date" value={d} onChange={(e) => setD(e.target.value)} />
          </label>
          <label>
            Minutos reales
            <input inputMode="decimal" placeholder={String(tot.min || 45)} value={min} onChange={(e) => setMin(e.target.value)} />
          </label>
          <label>
            Km reales
            <input inputMode="decimal" placeholder={tot.km ? String(tot.km).replace('.', ',') : '—'} value={km} onChange={(e) => setKm(e.target.value)} />
          </label>
          <label>
            Nota
            <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={120} placeholder="Cómo te has sentido…" />
          </label>
          {draft.editId && (
            <button type="button" className="btn ghost" onClick={() => setDraft(emptyDraft())}>
              Cancelar edición
            </button>
          )}
          <button className={`btn primary ${draft.editId ? '' : 'full'}`}>{draft.editId ? 'Guardar cambios' : 'Guardar como hecha'}</button>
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

export const emptyDraft = () => ({ name: '', blocks: [newBlock()] });
// Si la sesión se apuntó sin bloques, se crea uno con sus totales para poder editarla igual
const blocksOf = (x) => {
  if (x.sets?.length) return x.sets.map((s) => newBlock(s));
  const intensity = INTENSITIES.includes(x.t) ? x.t : 'Suave';
  if (x.km) return [b(1, x.km, 'km', intensity)];
  return [b(1, x.min || 30, 'min', intensity)];
};
export const draftFrom = (x, edit = false) => ({ name: x.name || '', blocks: blocksOf(x), ...(edit ? { editId: x.id, d: x.d, min: x.min, km: x.km, nota: x.nota } : {}) });
