import { useEffect, useState } from 'react';
import BarChart from '../components/BarChart.jsx';
import LineChart from '../components/LineChart.jsx';
import WeightChart from '../components/WeightChart.jsx';
import Heatmap from '../components/Heatmap.jsx';
import Icon from '../components/Icon.jsx';
import Goals from './progreso/Goals.jsx';
import Metabolismo from './Metabolismo.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { EVENT, HYROX_DATE, addDays, diffDays, formatShort, today } from '../lib/dates.js';
import { badges, calendar, lastWeeks, liftHistory, loggedLifts } from '../lib/progress.js';
import { trend, weights } from '../lib/metabolism.js';
import { nf } from '../lib/training.js';

const RANGES = [
  [4, '4 semanas'],
  [12, '12 semanas'],
  [20, '20 semanas']
];

const pct = (n) => (n == null ? '—' : `${Math.round(n * 100)} %`);

function Resumen() {
  const { state } = useStore();
  const [range, setRange] = useState(12);
  const lifts = loggedLifts(state);
  const [lift, setLift] = useState(null);
  const chosen = lift && lifts.includes(lift) ? lift : lifts[0];

  const weeks = lastWeeks(state, range);
  const now = weeks.at(-1);
  const prev = weeks.at(-2);
  const cal = calendar(state);
  const list = badges(state);
  const earned = list.filter((b) => b.done).length;
  const from = addDays(today(), -range * 7);
  const weightData = trend(weights(state)).filter((p) => p.d >= from);
  const history = chosen ? liftHistory(state, chosen) : [];
  const liftGain = history.length >= 2 ? history.at(-1).v - history[0].v : null;

  const bars = (key) =>
    weeks.map((w, i) => ({
      label: w.week >= 1 ? `S${w.week}` : formatShort(w.from),
      title: `Semana del ${formatShort(w.from)}`,
      v: w[key],
      target: key === 'km' ? w.planKm : undefined,
      current: i === weeks.length - 1
    }));

  const kpis = [
    { icon: 'pesa', label: 'Sesiones', value: now.sessions, delta: now.sessions - prev.sessions },
    { icon: 'ruta', label: 'Km corridos', value: nf(now.km), delta: now.km - prev.km, plan: now.planKm != null ? `de ${now.planKm} del plan` : null },
    { icon: 'trofeo', label: 'Toneladas', value: nf(now.tonnes), delta: now.tonnes - prev.tonnes },
    { icon: 'calendario', label: 'Misión cumplida', value: pct(now.score), delta: now.score != null && prev.score != null ? (now.score - prev.score) * 100 : null, suffix: ' pts' },
    { icon: 'balanza', label: 'Peso medio', value: now.weight ? `${nf(now.weight)} kg` : '—', delta: now.weight && prev.weight ? now.weight - prev.weight : null, suffix: ' kg', neutral: true }
  ];

  return (
    <div className="page">
      {/* Esta semana */}
      <section className="card">
        <div className="row between">
          <div>
            <h2 className="no-margin">Esta semana</h2>
            <p className="mute small no-margin">Desde el lunes {formatShort(now.from)}, comparado con la semana anterior</p>
          </div>
          <div className="tabs tabs-sm range-tabs" role="radiogroup" aria-label="Periodo de las gráficas">
            {RANGES.map(([n, l]) => (
              <button key={n} type="button" role="radio" aria-checked={range === n} className={range === n ? 'on' : ''} onClick={() => setRange(n)}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <div className="kpi-grid kpi-5">
          {kpis.map((k) => (
            <div key={k.label} className="kpi">
              <span className="kpi-icon">
                <Icon name={k.icon} size={18} />
              </span>
              <b>{k.value}</b>
              <small>{k.label}</small>
              {k.delta != null && Math.abs(k.delta) >= 0.05 && (
                <span className={`trend-pill ${k.neutral ? '' : k.delta > 0 ? 'pos' : 'neg'}`}>
                  {k.delta > 0 ? '▲' : '▼'} {nf(Math.abs(k.delta))}
                  {k.suffix || ''}
                </span>
              )}
              {k.plan && <small className="mute">{k.plan}</small>}
            </div>
          ))}
        </div>
      </section>

      {/* Calendario */}
      <section className="card">
        <div className="row between">
          <div>
            <h2 className="no-margin">Calendario del plan</h2>
            <p className="mute small no-margin">
              Cada cuadro es un día: cuanto más dorado, más misión cumpliste. El borde azul marca {EVENT.real ? EVENT.nombre : 'el final del ciclo'}.
            </p>
          </div>
          <span className="pill">
            {Math.max(0, diffDays(today(), HYROX_DATE))} {EVENT.real ? `días para ${EVENT.nombre}` : 'días de ciclo'}
          </span>
        </div>
        <Heatmap weeks={cal.weeks} weekLabel={(w) => (w % 4 === 0 ? `S${w + 1}` : '')} />
      </section>

      <div className="grid-2">
        <section className="card">
          <h2>Volumen de gimnasio</h2>
          <p className="mute small">Toneladas levantadas por semana (kg × repeticiones).</p>
          <BarChart data={bars('tonnes')} unit="t" />
        </section>
        <section className="card">
          <h2>Kilómetros</h2>
          <p className="mute small">Lo que corriste cada semana frente a lo que marcaba el plan.</p>
          <BarChart data={bars('km')} unit="km" targetLabel="Plan" />
        </section>
      </div>

      <div className="grid-2">
        <section className="card">
          <h2>Peso</h2>
          <WeightChart data={weightData} />
        </section>
        <section className="card">
          <div className="row between">
            <h2 className="no-margin">Fuerza</h2>
            {lifts.length > 0 && (
              <select className="compact-select" value={chosen} onChange={(e) => setLift(e.target.value)} aria-label="Ejercicio">
                {lifts.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            )}
          </div>
          {chosen ? (
            <>
              <p className="mute small">
                1RM estimado de tu mejor serie en cada sesión
                {liftGain != null && (
                  <>
                    {' · '}
                    <b className={liftGain >= 0 ? 'pos-text' : 'neg-text'}>
                      {liftGain >= 0 ? '+' : ''}
                      {nf(liftGain)} kg
                    </b>{' '}
                    desde el principio
                  </>
                )}
              </p>
              <LineChart data={history} unit="kg" label="1RM" />
            </>
          ) : (
            <p className="mute">Cuando guardes sesiones con peso, aquí verás cómo sube cada ejercicio.</p>
          )}
        </section>
      </div>

      <Goals />
        <section className="card">
          <div className="row between">
            <h2 className="no-margin">Logros</h2>
            <span className="pill">
              {earned} de {list.length}
            </span>
          </div>
          <div className="badges">
            {list.map((b) => (
              <div key={b.id} className={`badge ${b.done ? 'on' : ''}`} title={b.desc}>
                <span className="badge-icon">
                  <Icon name={b.icon} size={20} />
                </span>
                <b>{b.name}</b>
                <small>{b.desc}</small>
              </div>
            ))}
          </div>
        </section>
    </div>
  );
}

const PTABS = [
  ['resumen', 'Entrenos y objetivos'],
  ['cuerpo', 'Cuerpo y metabolismo']
];

export default function Progreso() {
  const [tab, setTab] = useState(() => sessionStorage.getItem('kynetia-prog-tab') || 'resumen');
  // Se borra después de montar (si se borrara al leer, un segundo montaje lo perdería)
  useEffect(() => {
    sessionStorage.removeItem('kynetia-prog-tab');
  }, []);
  return (
    <div className="stack">
      <div className="tabs" role="tablist" aria-label="Progreso">
        {PTABS.map(([id, label]) => (
          <button key={id} role="tab" type="button" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'resumen' ? <Resumen /> : <Metabolismo />}
    </div>
  );
}
