import { useState } from 'react';
import Icon from './Icon.jsx';

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
const DOW = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

/**
 * Historial con el mismo formato en todos los deportes:
 * fecha a la izquierda, título y datos en «chips», la nota aparte
 * y borrar con un icono discreto (pide confirmación).
 *
 * items: [{ id, d, title, stats: [texto], highlight?: texto, note?: texto, extra?: nodo, detail?: nodo (a todo el ancho) }]
 */
export default function HistoryList({ items, onRemove, empty = 'Aún no hay nada apuntado.', limit = 30 }) {
  const [confirm, setConfirm] = useState(null);
  const [all, setAll] = useState(false);
  if (!items.length) return <p className="mute">{empty}</p>;
  const shown = all ? items : items.slice(0, limit);
  return (
    <>
      <ul className="hist">
        {shown.map((x) => {
          const date = new Date(`${x.d}T12:00`);
          return (
            <li key={x.id} className={confirm === x.id ? 'confirming' : ''}>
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
              </div>
              {onRemove &&
                (confirm === x.id ? (
                  <div className="hist-confirm">
                    <button type="button" className="btn small-btn danger" onClick={() => onRemove(x.id)}>
                      Borrar
                    </button>
                    <button type="button" className="btn small-btn ghost" onClick={() => setConfirm(null)}>
                      No
                    </button>
                  </div>
                ) : (
                  <button type="button" className="hist-del" aria-label={`Borrar ${x.title} del ${x.d}`} onClick={() => setConfirm(x.id)}>
                    <Icon name="papelera" size={16} />
                  </button>
                ))}
              {x.detail && <div className="hist-detail">{x.detail}</div>}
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
