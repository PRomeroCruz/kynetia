import Icon from './Icon.jsx';
import { deltaPct } from '../lib/weekly.js';
import { formatShort } from '../lib/dates.js';
import { nf } from '../lib/training.js';

const fmt = (n) => Math.round(n).toLocaleString('es-ES');

/* Diferencia con la semana anterior: ▲ 12 % en verde, ▼ 8 % en rojo */
function Delta({ now, before }) {
  const p = deltaPct(now, before);
  if (p == null || p === 0) return null;
  return <span className={`wk-delta ${p > 0 ? 'up' : 'down'}`}>{p > 0 ? `▲ ${p} %` : `▼ ${Math.abs(p)} %`}</span>;
}

/* Tarjeta «Tu semana»: el domingo la que termina, el lunes la que acaba de terminar */
export default function WeeklyCard({ data }) {
  const { prev } = data;
  const tiles = [
    data.kg > 0 && { icon: 'pesa', label: 'Kilos levantados', value: fmt(data.kg), unit: 'kg', now: data.kg, before: prev.kg, sub: `${data.sessions} ${data.sessions === 1 ? 'sesión' : 'sesiones'}` },
    data.run > 0 && { icon: 'ruta', label: 'Corriendo', value: nf(data.run), unit: 'km', now: data.run, before: prev.run },
    data.bike > 0 && { icon: 'bici', label: 'En bici', value: nf(data.bike), unit: 'km', now: data.bike, before: prev.bike },
    data.swim > 0 && { icon: 'gota', label: 'Nadando', value: fmt(data.swim), unit: 'm', now: data.swim, before: prev.swim },
    { icon: 'laurel', label: 'Días ganados', value: data.won, unit: '/ 7', now: data.won, before: prev.won, sub: 'al 80 % o más' },
    { icon: 'fuego', label: 'Racha', value: data.streak, unit: data.streak === 1 ? 'día' : 'días' }
  ].filter(Boolean);

  const better = data.kg > prev.kg || data.run + data.bike > prev.run + prev.bike || data.won > prev.won;
  const msg = data.records.length
    ? `${data.records.length === 1 ? 'Un récord nuevo' : `${data.records.length} récords nuevos`} esta semana. Así se avanza.`
    : better
      ? 'Mejor que la semana pasada. Sigue así.'
      : data.won >= 5
        ? 'Semana sólida: constancia antes que heroicidades.'
        : 'Cada semana cuenta. La siguiente, un poco mejor.';

  return (
    <section className="card weekly" aria-label="Resumen de la semana">
      <div className="weekly-head">
        <div>
          <p className="eyebrow">{data.closing ? 'Cierras la semana' : 'Así fue tu semana'}</p>
          <h2>
            Tu semana <small>{formatShort(data.from)} – {formatShort(data.to)}</small>
          </h2>
        </div>
        <p className="weekly-msg">{msg}</p>
      </div>

      <div className="weekly-tiles">
        {tiles.map((t) => (
          <div key={t.label} className="weekly-tile">
            <span className="weekly-ico">
              <Icon name={t.icon} size={16} />
            </span>
            <small>{t.label}</small>
            <b>
              {t.value} <i>{t.unit}</i>
            </b>
            <span className="weekly-foot">
              {t.before != null && <Delta now={t.now} before={t.before} />}
              {t.sub && <em>{t.sub}</em>}
            </span>
          </div>
        ))}
      </div>

      {data.records.length > 0 && (
        <ul className="weekly-prs">
          {data.records.slice(0, 3).map((r) => (
            <li key={r.n}>
              <span className="weekly-pr-ico">
                <Icon name="trofeo" size={15} />
              </span>
              <b>{r.n}</b>
              <span>
                {nf(r.kg)} kg × {r.r}
              </span>
            </li>
          ))}
          {data.records.length > 3 && <li className="more">y {data.records.length - 3} más</li>}
        </ul>
      )}
    </section>
  );
}
