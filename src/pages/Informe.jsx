import { useState } from 'react';
import Logo from '../components/Logo.jsx';
import BarChart from '../components/BarChart.jsx';
import WeightChart from '../components/WeightChart.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { addDays, formatShort, today } from '../lib/dates.js';
import { dayScore, hasData } from '../lib/mission.js';
import { e1rm, exInfo, nf, sessionVolume } from '../lib/training.js';
import { dayTotal } from '../lib/nutrition.js';
import { trend, weights } from '../lib/metabolism.js';

const pad = (n) => String(n).padStart(2, '0');
const monthKey = (d) => d.slice(0, 7);
const monthName = (k) => {
  const [y, m] = k.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
};
const shift = (k, n) => {
  const [y, m] = k.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
const daysOf = (k) => {
  const [y, m] = k.split('-').map(Number);
  const n = new Date(y, m, 0).getDate();
  return Array.from({ length: n }, (_, i) => `${k}-${pad(i + 1)}`);
};

/* Informe mensual listo para imprimir o guardar en PDF */
export default function Informe() {
  const { state } = useStore();
  const [month, setMonth] = useState(monthKey(today()));
  const days = daysOf(month).filter((d) => d <= today());
  const inMonth = (d) => monthKey(d) === month;

  const gym = state.workouts.filter((w) => inMonth(w.d));
  const runs = state.runs.filter((r) => inMonth(r.d));
  const km = runs.reduce((a, r) => a + (r.km || 0), 0);
  const tonnes = gym.reduce((a, w) => a + sessionVolume(w), 0) / 1000;
  const logged = days.filter((d) => hasData(state, d));
  const score = logged.length ? logged.reduce((a, d) => a + dayScore(state, d), 0) / logged.length : null;
  const ws = weights(state).filter((w) => inMonth(w.d));
  const foodDays = days.filter((d) => (state.food[d] || []).length);
  const avgK = foodDays.length ? foodDays.reduce((a, d) => a + dayTotal(state, d).k, 0) / foodDays.length : null;
  const avgP = foodDays.length ? foodDays.reduce((a, d) => a + dayTotal(state, d).p, 0) / foodDays.length : null;

  // Mejores marcas del mes
  const best = {};
  gym.forEach((w) =>
    w.ex.forEach((x) => {
      if (exInfo(x.n).unit !== 'kg') return;
      x.sets.forEach((s) => {
        const v = e1rm(s.kg, s.r);
        if (v && (!best[x.n] || v > best[x.n].v)) best[x.n] = { n: x.n, v, kg: s.kg, r: s.r, d: w.d };
      });
    })
  );
  const lifts = Object.values(best)
    .sort((a, b) => b.v - a.v)
    .slice(0, 6);

  // Semanas del mes (lunes a domingo)
  const weeks = [];
  daysOf(month).forEach((d) => {
    const dow = (new Date(`${d}T12:00`).getDay() + 6) % 7;
    if (!weeks.length || dow === 0) weeks.push([]);
    weeks.at(-1).push(d);
  });
  const weekRows = weeks.map((w) => ({
    label: `${formatShort(w[0])} – ${formatShort(w.at(-1))}`,
    sessions: gym.filter((x) => w.includes(x.d)).length,
    km: runs.filter((r) => w.includes(r.d)).reduce((a, r) => a + (r.km || 0), 0),
    tonnes: gym.filter((x) => w.includes(x.d)).reduce((a, x) => a + sessionVolume(x), 0) / 1000
  }));

  const kpis = [
    ['Sesiones de gimnasio', gym.length],
    ['Km corridos', nf(km)],
    ['Toneladas levantadas', nf(tonnes)],
    ['Misión media', score == null ? '—' : `${Math.round(score * 100)} %`],
    ['Peso', ws.length ? `${nf(ws[0].peso)} → ${nf(ws.at(-1).peso)} kg` : '—'],
    ['Media diaria', avgK ? `${Math.round(avgK).toLocaleString('es-ES')} kcal · ${Math.round(avgP)} g prot` : '—']
  ];

  return (
    <div className="page report">
      <div className="row between no-print">
        <div className="row">
          <button type="button" className="icon-btn" aria-label="Mes anterior" onClick={() => setMonth(shift(month, -1))}>
            ‹
          </button>
          <b className="cap report-month">{monthName(month)}</b>
          <button type="button" className="icon-btn" aria-label="Mes siguiente" disabled={month >= monthKey(today())} onClick={() => setMonth(shift(month, 1))}>
            ›
          </button>
        </div>
        <button type="button" className="btn primary" onClick={() => window.print()}>
          Guardar en PDF / imprimir
        </button>
      </div>

      <article className="card report-sheet">
        <header className="report-head">
          <span className="brand">
            <Logo size={34} />
            <span className="wordmark">Kynetia</span>
          </span>
          <div>
            <h1 className="cap">Informe de {monthName(month)}</h1>
            <p className="mute">
              {state.settings.nombre || 'Mi progreso'} · generado el {formatShort(today())}
            </p>
          </div>
        </header>

        <section className="report-kpis">
          {kpis.map(([l, v]) => (
            <div key={l}>
              <small>{l}</small>
              <b>{v}</b>
            </div>
          ))}
        </section>

        <section>
          <h2>Semana a semana</h2>
          <table className="report-table">
            <thead>
              <tr>
                <th>Semana</th>
                <th className="num">Sesiones</th>
                <th className="num">Km</th>
                <th className="num">Toneladas</th>
              </tr>
            </thead>
            <tbody>
              {weekRows.map((w) => (
                <tr key={w.label}>
                  <td>{w.label}</td>
                  <td className="num">{w.sessions}</td>
                  <td className="num">{nf(w.km)}</td>
                  <td className="num">{nf(w.tonnes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <div className="report-grid">
          <section>
            <h2>Volumen por semana</h2>
            <BarChart data={weekRows.map((w, i) => ({ label: `S${i + 1}`, title: w.label, v: w.tonnes }))} unit="t" />
          </section>
          <section>
            <h2>Peso</h2>
            <WeightChart data={trend(weights(state)).filter((p) => inMonth(p.d) || (p.d < `${month}-01` && p.d >= addDays(`${month}-01`, -7)))} />
          </section>
        </div>

        <section>
          <h2>Mejores marcas del mes</h2>
          {lifts.length ? (
            <table className="report-table">
              <thead>
                <tr>
                  <th>Ejercicio</th>
                  <th>Mejor serie</th>
                  <th className="num">1RM estimado</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {lifts.map((l) => (
                  <tr key={l.n}>
                    <td>{l.n}</td>
                    <td>
                      {nf(l.kg)} kg × {l.r}
                    </td>
                    <td className="num">{nf(l.v)} kg</td>
                    <td>{formatShort(l.d)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="mute">No hay sesiones con peso este mes.</p>
          )}
        </section>

        <footer className="report-foot mute small">
          Kynetia · Entrena. Registra. Evoluciona. · {logged.length} días con datos de {days.length}
        </footer>
      </article>
    </div>
  );
}
