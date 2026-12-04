import { useEffect, useState } from 'react';
import Icon from './Icon.jsx';

/**
 * Selector que se abre en el centro de la pantalla (en vez de la lista nativa,
 * que sale pegada al borde): deportes, ejercicios…
 * options: [[valor, nombre, detalle?]]  ·  list: una columna (para listas largas)
 */
export default function CenterPicker({ value, options, onChange, label = 'Elegir', title = 'Elige una opción', placeholder = 'Elige', list = false, compact = false, className = '' }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const current = options.find(([v]) => v === value) || [null, placeholder];
  const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const shown = q.trim() ? options.filter(([, n]) => norm(n).includes(norm(q.trim()))) : options;
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  return (
    <>
      <button type="button" className={`sport-pick-btn ${compact ? 'compact' : ''} ${className}`} aria-haspopup="dialog" aria-label={`${label}: ${current[1]}`} onClick={() => setOpen(true)}>
        <span className="grow">{current[1]}</span>
        <span className="sport-pick-chev" aria-hidden="true">
          <Icon name="abajo" size={16} />
        </span>
      </button>
      {open && (
        <div className="sport-pick-modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="sport-pick-box">
            <div className="row between">
              <h2 className="no-margin">{title}</h2>
              <button type="button" className="icon-btn" aria-label="Cerrar" onClick={() => setOpen(false)}>
                ×
              </button>
            </div>
            {options.length > 10 && (
              <input type="search" className="sport-pick-search" placeholder="Buscar…" aria-label="Buscar" value={q} onChange={(e) => setQ(e.target.value)} />
            )}
            <div className={list ? 'sport-pick-list' : 'sport-pick-grid'}>
              {shown.map(([v, n, e]) => (
                <button
                  key={v}
                  type="button"
                  className={v === value ? 'on' : ''}
                  aria-pressed={v === value}
                  onClick={() => {
                    onChange(v);
                    setOpen(false);
                    setQ('');
                  }}
                >
                  <b>{n}</b>
                  {e && <small>{e}</small>}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
