import LineChart from './LineChart.jsx';
import { formatShort } from '../lib/dates.js';
import { e1rm, exInfo, nf } from '../lib/training.js';

/* Historial de un ejercicio: evolución del 1RM estimado y últimas sesiones */
export default function ExerciseHistory({ workouts, name }) {
  const info = exInfo(name);
  const sessions = workouts
    .map((w) => {
      const x = w.ex.find((e) => e.n === name);
      if (!x?.sets.length) return null;
      const best = x.sets.reduce((a, s) => (e1rm(s.kg, s.r) > e1rm(a.kg, a.r) || (info.unit !== 'kg' && s.r > a.r) ? s : a));
      return { d: w.d, sets: x.sets, best, v: info.unit === 'kg' ? e1rm(best.kg, best.r) : best.r };
    })
    .filter(Boolean)
    .sort((a, b) => (a.d < b.d ? -1 : 1));

  if (!sessions.length) return <p className="mute small ex-history">Es la primera vez que haces este ejercicio. A partir de hoy verás aquí cómo mejoras.</p>;

  const record = sessions.reduce((a, s) => (s.v > a.v ? s : a));
  const first = sessions[0];
  const gain = record.v - first.v;
  const unit = info.unit === 'kg' ? 'kg' : info.unit === 's' ? 's' : 'reps';

  return (
    <div className="ex-history">
      <div className="ex-history-stats">
        <span>
          <small>Récord {info.unit === 'kg' ? '(1RM est.)' : ''}</small>
          <b>
            {nf(record.v)} {unit}
          </b>
        </span>
        <span>
          <small>Sesiones</small>
          <b>{sessions.length}</b>
        </span>
        <span>
          <small>Desde la primera</small>
          <b className={gain > 0 ? 'pos-text' : ''}>
            {gain > 0 ? '+' : ''}
            {nf(gain)} {unit}
          </b>
        </span>
      </div>
      {sessions.length >= 2 && <LineChart data={sessions.map((s) => ({ d: s.d, v: s.v }))} unit={unit} label={info.unit === 'kg' ? '1RM' : 'Mejor serie'} />}
      <ul className="ex-history-list">
        {sessions
          .slice(-5)
          .reverse()
          .map((s, i) => (
            <li key={s.d + i}>
              <span className="mute">{formatShort(s.d)}</span>
              <span className="grow">{s.sets.map((x) => (info.unit === 'kg' ? `${nf(x.kg)}×${x.r}` : x.r)).join(' · ')}</span>
              {s === record && <span className="pill">Récord</span>}
            </li>
          ))}
      </ul>
    </div>
  );
}
