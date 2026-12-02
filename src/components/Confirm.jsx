import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

/* =========================================================
   Ventana de confirmación para lo que no se puede deshacer
   (borrar una sesión, descartar un entreno, borrar la cuenta…).
   Uso: const confirm = useConfirm();
        if (await confirm({ title, text, ok: 'Borrar', danger: true })) …
   ========================================================= */
const ConfirmContext = createContext(() => Promise.resolve(false));

export function ConfirmProvider({ children }) {
  const [ask, setAsk] = useState(null); // { title, text, ok, cancel, danger, resolve }
  const okRef = useRef(null);

  const confirm = useCallback((opts) => new Promise((resolve) => setAsk({ cancel: 'Cancelar', ok: 'Aceptar', ...opts, resolve })), []);

  const close = (value) => {
    ask?.resolve(value);
    setAsk(null);
  };

  useEffect(() => {
    if (!ask) return undefined;
    okRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && close(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {ask && (
        <div className="palette-backdrop confirm-backdrop" onMouseDown={(e) => e.target === e.currentTarget && close(false)}>
          <div className={`dialog confirm ${ask.danger ? 'danger' : ''}`} role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-text">
            <span className="confirm-ico" aria-hidden="true">
              <Icon name={ask.danger ? 'papelera' : 'info'} size={22} />
            </span>
            <h2 id="confirm-title">{ask.title}</h2>
            {ask.text && <p id="confirm-text">{ask.text}</p>}
            <div className="confirm-actions">
              <button type="button" className="btn ghost" onClick={() => close(false)}>
                {ask.cancel}
              </button>
              <button ref={okRef} type="button" className={`btn ${ask.danger ? 'danger-solid' : 'primary'}`} onClick={() => close(true)}>
                {ask.ok}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmContext);
