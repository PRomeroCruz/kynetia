import { Component } from 'react';

/* =========================================================
   Si algo falla al pintar la app, en vez de quedarse la
   pantalla en negro:
   - Si es una pieza de una versión anterior que ya no existe
     (pasa al volver a la app tras publicar una versión nueva),
     recarga una vez sola y carga la versión nueva.
   - Si no, muestra un aviso con un botón para recargar.
   ========================================================= */
const KEY = 'kynetia-chunk-reload';

export const isChunkError = (err) => /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk|ChunkLoadError|Unable to preload CSS/i.test(String(err?.message || err));

/* Recarga una sola vez por minuto (así nunca entra en bucle) */
export function reloadOnce() {
  // Sin conexión recargar no sirve de nada (y dejaría la pantalla en blanco)
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  const last = Number(sessionStorage.getItem(KEY) || 0);
  if (Date.now() - last < 60000) return false;
  sessionStorage.setItem(KEY, String(Date.now()));
  window.location.reload();
  return true;
}

export default class AppErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    if (isChunkError(error)) reloadOnce();
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="crash" role="alert">
        <div className="crash-card">
          <span className="crash-mark" aria-hidden="true">
            K
          </span>
          <h1>Kynetia se ha quedado a medias</h1>
          <p>
            {typeof navigator !== 'undefined' && navigator.onLine === false
              ? 'Esta sección aún no estaba guardada en el móvil y ahora no hay conexión. Vuelve a Hoy o recarga cuando tengas red. Tus datos están a salvo.'
              : 'Suele pasar al volver a la app justo después de una actualización. Tus datos están a salvo.'}
          </p>
          <button type="button" className="btn primary" onClick={() => window.location.reload()}>
            Volver a cargar
          </button>
        </div>
      </div>
    );
  }
}
