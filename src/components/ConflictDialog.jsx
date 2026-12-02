import { useAccount } from '../store/AccountContext.jsx';

const when = (d) => (d ? new Date(d).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');

/* Cuando la cuenta y este dispositivo tienen datos distintos, el usuario elige cuáles se quedan */
export default function ConflictDialog() {
  const { conflict, resolveConflict } = useAccount();
  if (!conflict) return null;
  const first = conflict.reason === 'first';
  const n = conflict.data || {};
  const count = (n.workouts || []).length;

  return (
    <div className="palette-backdrop">
      <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="conflict-title">
        <h2 id="conflict-title">{first ? '¿Qué datos quieres usar?' : 'Hay cambios en otro dispositivo'}</h2>
        <p className="mute">
          {first
            ? 'Tu cuenta ya tiene datos guardados y este dispositivo también. Elige con cuáles te quedas: los otros se sustituyen.'
            : 'Mientras cambiabas cosas aquí, se guardaron otras desde otro dispositivo. Elige qué versión se queda.'}
        </p>
        <div className="choice-grid">
          <button type="button" className="choice" onClick={() => resolveConflict('server')}>
            <b>Los de mi cuenta</b>
            <small>
              {count} sesiones de gimnasio · guardados {when(conflict.updatedAt)}
            </small>
          </button>
          <button type="button" className="choice" onClick={() => resolveConflict('device')}>
            <b>Los de este dispositivo</b>
            <small>Se suben a tu cuenta y sustituyen a los otros</small>
          </button>
        </div>
        <p className="mute small">Si dudas, descarga antes una copia en Perfil → Datos y copia.</p>
      </div>
    </div>
  );
}
