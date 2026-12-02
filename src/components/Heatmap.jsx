import { EVENT, formatLong } from '../lib/dates.js';

const LEVELS = ['Sin datos', 'Menos del 25 %', '25-50 %', '50-75 %', '75-100 %'];

/* Calendario de cumplimiento: una columna por semana y una fila por día */
export default function Heatmap({ weeks, labels = true, legend = true, weekLabel }) {
  return (
    <div className="heat-wrap">
      <div className="heat" style={{ '--cols': weeks.length }}>
        {labels && (
          <div className="heat-days" aria-hidden="true">
            {['L', '', 'X', '', 'V', '', 'D'].map((l, i) => (
              <span key={i}>{l}</span>
            ))}
          </div>
        )}
        <div className="heat-grid" role="img" aria-label="Calendario de cumplimiento de la misión diaria">
          {weeks.map((days, w) => (
            <div key={w} className="heat-col">
              {days.map((c) => (
                <i
                  key={c.d}
                  className={`lv${c.level} ${c.hyrox ? 'goal-day' : ''}`}
                  title={`${formatLong(c.d)}${c.hyrox ? ` · ${EVENT.nombre}` : ''}${c.level >= 0 ? ` · ${LEVELS[c.level]}` : ''}`}
                />
              ))}
              {weekLabel && <small>{weekLabel(w)}</small>}
            </div>
          ))}
        </div>
      </div>
      {legend && (
        <div className="heat-legend" aria-hidden="true">
          <span>Menos</span>
          {[0, 1, 2, 3, 4].map((l) => (
            <i key={l} className={`lv${l}`} />
          ))}
          <span>Más</span>
        </div>
      )}
    </div>
  );
}
