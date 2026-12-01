import { DELOAD, PHASES, ROUTINES } from '../data/plan.js';
import { useGuide } from '../components/Guide.jsx';
import { dayPlan, phaseOf } from '../lib/plan.js';
import { DAY_NAMES, addDays, formatShort, today, weekOf, weekStart } from '../lib/dates.js';

export default function Plan() {
  const current = weekOf(today());
  const { open } = useGuide();

  return (
    <div className="page">
      <section className="card">
        <h2>Las 20 semanas</h2>
        <div className="phases">
          {PHASES.map((p) => (
            <div key={p.n} style={{ flex: p.b - p.a + 1 }} className={current >= p.a && current <= p.b ? 'on' : ''}>
              <b>{p.n}</b>
              <small>
                S{p.a}
                {p.b > p.a ? `-${p.b}` : ''}
              </small>
            </div>
          ))}
        </div>

        {Array.from({ length: 20 }, (_, i) => i + 1).map((w) => (
          <details key={w} className="week-row" open={w === current}>
            <summary>
              <span>
                Semana {w} · {formatShort(weekStart(w))}
              </span>
              <span className="mute small">
                {phaseOf(w).n}
                {DELOAD.includes(w) ? ' · descarga' : ''}
                {w === current ? ' · ahora' : ''}
              </span>
            </summary>
            <div className="week-days">
              {DAY_NAMES.map((name, i) => {
                const p = dayPlan(w, i);
                return (
                  <div key={name}>
                    <b>
                      {name} {formatShort(addDays(weekStart(w), i))}
                    </b>
                    {p.gym && <span>{`${p.gym} · ${ROUTINES[p.gym].n}`}</span>}
                    {p.run && <span className="run">{p.run}</span>}
                    {p.note && <small className="mute">{p.note}</small>}
                  </div>
                );
              })}
            </div>
          </details>
        ))}
      </section>

      <section className="card">
        <h2>Rutinas</h2>
        <div className="routines">
          {Object.entries(ROUTINES).map(([code, r]) => (
            <div key={code} className="routine">
              <h3>
                <span className="code">{code}</span> {r.n}
              </h3>
              <ul>
                {r.ex.map(([name, sets, reps]) => (
                  <li key={name}>
                    <button type="button" className="link-text" onClick={() => open(name)}>
                      {name}
                    </button>
                    <span className="num">
                      {sets} × {reps}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mute small">
          Deja 1-2 repeticiones en recámara. Cuando llegues al tope del rango en todas las series, sube el peso.
        </p>
      </section>
    </div>
  );
}
