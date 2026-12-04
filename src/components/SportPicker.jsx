import { useEffect, useState } from 'react';

/**
 * Selector de deporte: un botón que abre, en el centro de la pantalla,
 * una cuadrícula con todos los deportes (símbolo + nombre).
 * options: [[valor, nombre, símbolo]]
 */
export default function SportPicker({ value, options, onChange, label = 'Deporte', title = 'Elige el deporte' }) {
  const [open, setOpen] = useState(false);
  const current = options.find(([v]) => v === value) || [null, 'Elige un deporte', '＋'];
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  return (
    <>
      <button type="button" className="sport-pick-btn" aria-haspopup="dialog" aria-label={`${label}: ${current[1]}`} onClick={() => setOpen(true)}>
        <span className="sport-pick-ico" aria-hidden="true">
          {current[2]}
        </span>
        <span className="grow">{current[1]}</span>
        <span className="mute" aria-hidden="true">
          Cambiar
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
            <div className="sport-pick-grid">
              {options.map(([v, n, e]) => (
                <button
                  key={v}
                  type="button"
                  className={v === value ? 'on' : ''}
                  aria-pressed={v === value}
                  onClick={() => {
                    onChange(v);
                    setOpen(false);
                  }}
                >
                  <span aria-hidden="true">{e}</span>
                  <small>{n}</small>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
