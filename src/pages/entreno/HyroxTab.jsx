import { useState } from 'react';
import HistoryList from '../../components/HistoryList.jsx';
import { useStore } from '../../store/StoreContext.jsx';
import { STATIONS } from '../../data/hyrox.js';
import { formatShort, today } from '../../lib/dates.js';
import Select from '../../components/Select.jsx';
import { hyroxBest, hyroxEstimate, mmss, parseTime } from '../../lib/training.js';

const stationName = (id) => STATIONS.find(([s]) => s === id)?.[1] || '';

export default function HyroxTab() {
  const { state, addItem, removeItem, updateItem, notify } = useStore();
  const [test, setTest] = useState({ st: STATIONS[0][0], t: '', d: today() });
  const [sim, setSim] = useState({ t: '', d: today() });
  const best = hyroxBest(state.hyroxTests);
  const estimate = hyroxEstimate(state.hyroxTests);

  function saveTest(e) {
    e.preventDefault();
    const sec = parseTime(test.t);
    if (!sec) return notify('Pon el tiempo así: 4:30');
    addItem('hyroxTests', { d: test.d, st: test.st, sec });
    setTest({ ...test, t: '' });
    notify('Tiempo guardado');
  }

  function saveSim(e) {
    e.preventDefault();
    const sec = parseTime(sim.t);
    if (!sec) return notify('Pon el tiempo así: 1:35:00');
    addItem('hyroxSims', { d: sim.d, sec });
    setSim({ ...sim, t: '' });
    notify('Simulación guardada');
  }

  const log = [
    ...state.hyroxSims.map((x) => ({ ...x, list: 'hyroxSims', label: 'Simulación completa' })),
    ...state.hyroxTests.map((x) => ({ ...x, list: 'hyroxTests', label: stationName(x.st) }))
  ]
    .sort((a, b) => (a.d < b.d ? 1 : -1))
    .slice(0, 30);

  return (
    <>
      <div className="grid-2">
        <section className="card">
          <h2>Test de estación</h2>
          <p className="mute small">Cronometra una estación completa (o 1 km corriendo) y apúntala. Así ves dónde pierdes más tiempo.</p>
          <form className="form form-grid" onSubmit={saveTest}>
            <label className="full">
              Estación
              <Select title="Estación" value={test.st} onChange={(e) => setTest({ ...test, st: e.target.value })}>
                {STATIONS.map(([id, n]) => (
                  <option key={id} value={id}>
                    {n}
                  </option>
                ))}
              </Select>
            </label>
            <label>
              Tiempo (mm:ss)
              <input placeholder="4:30" value={test.t} onChange={(e) => setTest({ ...test, t: e.target.value })} />
            </label>
            <label>
              Fecha
              <input type="date" value={test.d} onChange={(e) => setTest({ ...test, d: e.target.value })} />
            </label>
            <button className="btn primary full">Guardar tiempo</button>
          </form>

          <h3 className="mt">Simulación completa</h3>
          <form className="form form-grid" onSubmit={saveSim}>
            <label>
              Tiempo total (h:mm:ss)
              <input placeholder="1:35:00" value={sim.t} onChange={(e) => setSim({ ...sim, t: e.target.value })} />
            </label>
            <label>
              Fecha
              <input type="date" value={sim.d} onChange={(e) => setSim({ ...sim, d: e.target.value })} />
            </label>
            <button className="btn full">Guardar simulación</button>
          </form>
        </section>

        <section className="card">
          <h2>Tiempo estimado</h2>
          {estimate.total ? (
            <>
              <p className="big-num">{mmss(estimate.total)}</p>
              <p className="mute small">
                Suma de tus mejores estaciones, 8 km a tu mejor km con un 15 % de fatiga y 30 s por transición. Es una estimación.
              </p>
            </>
          ) : (
            <p className="mute">
              Te faltan {estimate.missing.length} de 9 tests: {estimate.missing.join(', ')}.
            </p>
          )}
          <table className="table">
            <thead>
              <tr>
                <th>Estación</th>
                <th className="r">Mejor</th>
                <th className="r">Fecha</th>
              </tr>
            </thead>
            <tbody>
              {STATIONS.map(([id, n]) => (
                <tr key={id}>
                  <td>{n}</td>
                  <td className="r num">{best[id] ? mmss(best[id].sec) : '—'}</td>
                  <td className="r mute small">{best[id] ? formatShort(best[id].d) : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section className="card">
        <h2>Registros</h2>
        <HistoryList
          empty="Aún no hay tiempos. A partir de la fase específica (semana 13) es buen momento para hacer tests."
          onRemove={(id) => {
            const x = log.find((q) => q.id === id);
            if (x) removeItem(x.list, id);
          }}
          onEdit={(id, patch) => {
            const x = log.find((q) => q.id === id);
            if (x) updateItem(x.list, id, patch);
          }}
          fields={[
            { k: 'd', label: 'Fecha', type: 'date' },
            { k: 'sec', label: 'Tiempo', type: 'time' },
            { k: 'nota', label: 'Nota', type: 'text' }
          ]}
          items={log.map((x) => ({ raw: x, id: x.id, d: x.d, title: x.label, highlight: mmss(x.sec), note: x.nota }))}
        />
      </section>
    </>
  );
}
