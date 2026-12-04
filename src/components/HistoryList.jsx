import { useState } from 'react';
import Icon from './Icon.jsx';
import Select from './Select.jsx';
import { useConfirm } from './Confirm.jsx';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
const DOW = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

/**
 * Historial con el mismo formato en todos los deportes:
 * fecha a la izquierda, título y datos en «chips», la nota aparte
 * y borrar con un icono discreto (pide confirmación).
 *
 * items: [{ id, d, title, stats: [texto], highlight?: texto, note?: texto, extra?: nodo, detail?: nodo (a todo el ancho), raw?: objeto }]
 * fields + onEdit: para editar cada registro ahí mismo.
 *   fields: [{ k, label, type: 'date' | 'num' | 'text' | 'select' | 'time', options?: [[valor, texto]] }]
 *   onEdit(id, cambios)
 * onEditFull(registro): en vez del formulario sencillo abre el editor completo (series o bloques).
 */
const toTime = (sec) => (sec == null ? '' : `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`);
const fromTime = (t) => {
  const m = String(t).trim().match(/^(\d+):(\d{1,2})$/);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  const n = Number(String(t).replace(',', '.'));
  return Number.isFinite(n) ? Math.round(n * 60) : null;
};

function EditForm({ x, fields, onSave, onCancel }) {
  const [v, setV] = useState(() => Object.fromEntries(fields.map((f) => [f.k, f.type === 'time' ? toTime(x.raw?.[f.k]) : (x.raw?.[f.k] ?? '')])));
  const submit = (e) => {
    e.preventDefault();
    const patch = {};
    fields.forEach((f) => {
      const val = v[f.k];
      if (f.type === 'num') patch[f.k] = val === '' ? null : Number(String(val).replace(',', '.')) || 0;
      else if (f.type === 'time') patch[f.k] = val === '' ? null : fromTime(val);
      else patch[f.k] = typeof val === 'string' ? val.trim() : val;
    });
    if (!patch.d) delete patch.d;
    onSave(patch);
  };
  return (
    <form className="form form-grid hist-edit" onSubmit={submit}>
      {fields.map((f) => (
        <label key={f.k} className={f.type === 'text' ? 'full' : ''}>
          {f.label}
          {f.type === 'select' ? (
            <Select title={f.label} value={v[f.k]} onChange={(e) => setV({ ...v, [f.k]: e.target.value })}>
              {f.options.map(([val, txt]) => (
                <option key={val} value={val}>
                  {txt}
                </option>
              ))}
            </Select>
          ) : (
            <input
              type={f.type === 'date' ? 'date' : 'text'}
              inputMode={f.type === 'num' ? 'decimal' : undefined}
              placeholder={f.type === 'time' ? 'mm:ss' : ''}
              value={v[f.k] ?? ''}
              maxLength={f.type === 'text' ? 120 : undefined}
              onChange={(e) => setV({ ...v, [f.k]: e.target.value })}
            />
          )}
        </label>
      ))}
      <div className="row full hist-edit-actions">
        <button type="button" className="btn ghost" onClick={onCancel}>
          Cancelar
        </button>
        <button className="btn primary">Guardar cambios</button>
      </div>
    </form>
  );
}

export default function HistoryList({ items, onRemove, onEdit, onEditFull, fields, empty = 'Aún no hay nada apuntado.', limit = 30 }) {
  const ask = useConfirm();
  const [all, setAll] = useState(false);
  const [editing, setEditing] = useState(null);
  if (!items.length) return <p className="mute">{empty}</p>;
  const shown = all ? items : items.slice(0, limit);
  return (
    <>
      <ul className="hist">
        {shown.map((x) => {
          const date = new Date(`${x.d}T12:00`);
          return (
            <li key={x.id}>
              <div className="hist-date" aria-hidden="true">
                <small>{DOW[date.getDay()]}</small>
                <b>{date.getDate()}</b>
                <small>{MONTHS[date.getMonth()]}</small>
              </div>
              <div className="hist-body">
                <div className="hist-top">
                  <b className="hist-title">{x.title}</b>
                  {x.highlight && <span className="hist-hl">{x.highlight}</span>}
                </div>
                {!!x.stats?.length && (
                  <div className="hist-stats">
                    {x.stats.filter(Boolean).map((s) => (
                      <span key={s}>{s}</span>
                    ))}
                  </div>
                )}
                {x.note && (
                  <p className="hist-note">
                    <span>Nota</span>
                    {x.note}
                  </p>
                )}
                {x.extra}
                {onEditFull && (
                  <button type="button" className="chip-btn hist-toggle" onClick={() => onEditFull(x.raw || x)}>
                    Editar sesión
                  </button>
                )}
                {!onEditFull && onEdit && fields && editing !== x.id && (
                  <button type="button" className="chip-btn hist-toggle" onClick={() => setEditing(x.id)}>
                    Editar
                  </button>
                )}
              </div>
              {onRemove && (
                <button
                  type="button"
                  className="hist-del"
                  aria-label={`Borrar ${x.title} del ${x.d}`}
                  onClick={async () => {
                    const ok = await ask({ title: `¿Borrar «${x.title}»?`, text: `Se borra lo que apuntaste el ${date.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}. No se puede deshacer.`, ok: 'Borrar', danger: true });
                    if (ok) onRemove(x.id);
                  }}
                >
                  <Icon name="papelera" size={16} />
                </button>
              )}
              {x.detail && <div className="hist-detail">{x.detail}</div>}
              {editing === x.id && (
                <div className="hist-detail">
                  <EditForm
                    x={x}
                    fields={fields}
                    onCancel={() => setEditing(null)}
                    onSave={(patch) => {
                      onEdit(x.id, patch);
                      setEditing(null);
                    }}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {items.length > limit && (
        <button type="button" className="btn small-btn ghost hist-more" onClick={() => setAll(!all)}>
          {all ? 'Ver menos' : `Ver todo (${items.length})`}
        </button>
      )}
    </>
  );
}
