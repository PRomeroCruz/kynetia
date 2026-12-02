import Elapsed from './Elapsed.jsx';
import { useWorkout } from '../store/WorkoutContext.jsx';

/* Franja «Entrenando» bajo la cabecera: en cualquier sección, y también
   si la sesión está abierta en otro dispositivo */
export default function LiveStrip({ route }) {
  const { draft, counts, next, remote } = useWorkout();
  if (draft) {
    if (route === 'entreno') return null; // allí ya está la barra de la sesión
    return (
      <a className="live-strip" href="#entreno" onClick={() => sessionStorage.setItem('kynetia-tab', 'gym')}>
        <i className="live-dot" aria-hidden="true" />
        <b>Entrenando</b>
        <span className="live-what">{draft.rn}</span>
        <Elapsed start={draft.start} />
        <span>
          {counts.done}/{counts.total} series
        </span>
        {next && <span className="live-next">Siguiente: {next}</span>}
        <span className="live-go">Volver al entreno →</span>
      </a>
    );
  }
  if (remote) {
    return (
      <div className="live-strip remote" role="status">
        <i className="live-dot" aria-hidden="true" />
        <b>Entrenando en tu {remote.device || 'otro dispositivo'}</b>
        <span className="live-what">{remote.title}</span>
        <Elapsed start={remote.start} />
        <span>
          {remote.done}/{remote.total} series
        </span>
        {remote.next && <span className="live-next">Siguiente: {remote.next}</span>}
      </div>
    );
  }
  return null;
}
