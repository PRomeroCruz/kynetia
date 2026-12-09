import Elapsed from './Elapsed.jsx';
import { useWorkout } from '../store/WorkoutContext.jsx';

/* Franja «Entrenando» bajo la cabecera: en cualquier sección, y también
   si la sesión está abierta en otro dispositivo */
export default function LiveStrip({ route }) {
  const { draft, counts, remote } = useWorkout();
  if (draft) {
    if (route === 'entreno') return null; // allí ya está la barra de la sesión
    return (
      <a className="live-strip" href="#entreno" onClick={() => sessionStorage.setItem('kynetia-tab', 'gym')} aria-label={`Entrenando ${draft.rn}: volver al entreno`}>
        <i className="live-dot" aria-hidden="true" />
        <span className="ls-txt">
          <small>Entrenando</small>
          <b>{draft.rn}</b>
        </span>
        <Elapsed start={draft.start} />
        <span className="ls-sets">
          {counts.done}/{counts.total}
          <small> series</small>
        </span>
        <span className="ls-go">Volver</span>
      </a>
    );
  }
  if (remote) {
    return (
      <div className="live-strip remote" role="status">
        <i className="live-dot" aria-hidden="true" />
        <span className="ls-txt">
          <small>Entrenando en tu {remote.device || 'otro dispositivo'}</small>
          <b>{remote.title}</b>
        </span>
        <Elapsed start={remote.start} />
        <span className="ls-sets">
          {remote.done}/{remote.total}
          <small> series</small>
        </span>
      </div>
    );
  }
  return null;
}
