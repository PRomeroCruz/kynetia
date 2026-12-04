import { useEffect, useRef, useState } from 'react';

/**
 * Asistente siempre a mano, sin pestaña aparte:
 *  - Pantalla muy ancha: el formulario queda fijo en el margen izquierdo.
 *  - Resto: una lengüeta fija en el borde izquierdo (o un aviso arriba en el móvil)
 *    que abre el formulario en un panel lateral.
 * Al generar, el resultado sale en una ventana centrada y, si la cierras sin guardar,
 * queda un aviso «Tu … está lista» para volver a verla.
 */
export default function AssistDock({ id, label, cta, intro, panel, result, ready, readyText, view, setView }) {
  const [drawer, setDrawer] = useState(false);
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 1780px)').matches);
  const dock = useRef(null);
  const tabRef = useRef(null);

  // Lo fijo a la izquierda nunca pisa el pie: cuando el pie entra en pantalla, sube con él
  useEffect(() => {
    let raf = 0;
    const place = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const foot = document.querySelector('.foot')?.getBoundingClientRect().top ?? Infinity;
        if (dock.current) {
          // Primero se acorta (con su propio scroll); si ya no cabe, sube con el pie
          const max = Math.max(240, Math.min(window.innerHeight - 108, foot - 16 - 92));
          dock.current.style.maxHeight = `${max}px`;
          dock.current.style.top = `${Math.min(92, foot - 16 - Math.min(max, dock.current.scrollHeight))}px`;
        }
        if (tabRef.current) {
          const h = tabRef.current.offsetHeight;
          const mid = window.innerHeight / 2 - h / 2;
          tabRef.current.style.top = `${Math.min(mid, foot - 16 - h)}px`;
        }
      });
    };
    place();
    window.addEventListener('scroll', place, { passive: true });
    window.addEventListener('resize', place);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(place) : null;
    if (ro && dock.current) ro.observe(dock.current);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', place);
      window.removeEventListener('resize', place);
      ro?.disconnect();
    };
  }, [wide]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1780px)');
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    // Desde otras pantallas (Hoy) se puede pedir abrirlo
    const open = (e) => e.detail === id && setDrawer(true);
    window.addEventListener('kynetia-assist', open);
    if (sessionStorage.getItem('kynetia-assist') === id) {
      sessionStorage.removeItem('kynetia-assist');
      setDrawer(true);
    }
    return () => {
      mq.removeEventListener('change', on);
      window.removeEventListener('kynetia-assist', open);
    };
  }, [id]);

  // Al tener resultado nuevo se cierra el panel y se enseña
  useEffect(() => {
    if (view) setDrawer(false);
  }, [view]);

  useEffect(() => {
    if (!drawer && !view) return undefined;
    const esc = (e) => e.key === 'Escape' && (view ? setView(false) : setDrawer(false));
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [drawer, view, setView]);

  return (
    <>
      {ready && !view && (
        <div className="assist-ready" role="status">
          <span className="assist-ready-dot" aria-hidden="true" />
          <div className="grow">
            <b>{readyText}</b>
            <small className="mute block">Está preparada pero aún no la has guardado.</small>
          </div>
          <button type="button" className="btn primary small-btn" onClick={() => setView(true)}>
            Ver
          </button>
        </div>
      )}

      {!wide && (
        <>
          <button type="button" ref={tabRef} className="assist-tab" aria-label={`Abrir ${label}`} onClick={() => setDrawer(true)}>
            <span>{label}</span>
          </button>
          <div className="assist-banner">
            <div className="grow">
              <b>{label}</b>
              <small className="mute block">{intro}</small>
            </div>
            <button type="button" className="btn small-btn" onClick={() => setDrawer(true)}>
              {cta}
            </button>
          </div>
        </>
      )}

      {wide ? (
        <aside ref={dock} className="card assist-panel assist-dock" aria-label={label}>
          {panel}
        </aside>
      ) : (
        drawer && (
          <div className="assist-drawer" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.target === e.currentTarget && setDrawer(false)}>
            <aside className="card assist-panel">
              <button type="button" className="icon-btn assist-close" aria-label="Cerrar" onClick={() => setDrawer(false)}>
                ×
              </button>
              {panel}
            </aside>
          </div>
        )
      )}

      {view && result && (
        <div className="assist-modal" role="dialog" aria-modal="true" aria-label={readyText} onClick={(e) => e.target === e.currentTarget && setView(false)}>
          <div className="assist-modal-box">
            <button type="button" className="icon-btn assist-close" aria-label="Cerrar" onClick={() => setView(false)}>
              ×
            </button>
            {result}
          </div>
        </div>
      )}
    </>
  );
}
