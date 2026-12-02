import { useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { bikeSession, dayPlan } from '../../lib/plan.js';
import { DAY_NAMES, addDays, dowOf, today, weekOf, weekStart } from '../../lib/dates.js';
import { nf, toNum } from '../../lib/training.js';
import HistoryList from '../../components/HistoryList.jsx';

const TYPES = ['Rodaje', 'Series', 'Salida larga', 'Rodillo', 'MTB', 'Competición'];
const EMPTY = { d: today(), t: 'Rodaje', km: '', min: '', desnivel: '', nota: '' };
const speed = (km, min) => (km && min ? `${nf(Math.round((km / (min / 60)) * 10) / 10)} km/h` : '');

export default function BikeTab() {
  const { state, addItem, removeItem, notify } = useStore();
  const [form, setForm] = useState(EMPTY);
  const d = today();
  const w = Math.min(20, Math.max(1, weekOf(d)));
  const todayPlan = dayPlan(weekOf(d), dowOf(d));
  const rides = [...(state.rides || [])].sort((a, b) => (a.d < b.d ? 1 : -1));
  const from = weekStart(w);
  const to = addDays(from, 6);
  const weekKm = rides.filter((r) => r.d >= from && r.d <= to).reduce((a, r) => a + (r.km || 0), 0);
  const totalKm = rides.reduce((a, r) => a + (r.km || 0), 0);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function submit(e) {
    e.preventDefault();
    const km = toNum(form.km);
    const min = toNum(form.min);
    if (!km && !min) return notify('Pon los km o los minutos');
    addItem('rides', { d: form.d || d, t: form.t, km, min, desnivel: toNum(form.desnivel), nota: form.nota.trim() });
    notify(`Salida guardada${km && min ? ` · ${speed(km, min)}` : ''}`);
    setForm({ ...EMPTY, d: form.d });
  }

  return (
    <>
      <div className="sport-layout">
        <section className="card">
          <h2>Apuntar salida en bici</h2>
          <p className="note">{todayPlan.bike ? <>Hoy toca: <b>{todayPlan.bike}</b></> : 'Hoy no toca bici en tu plan, pero puedes apuntar cualquier salida.'}</p>
          <form className="form form-grid" onSubmit={submit}>
            <label>
              Fecha
              <input type="date" value={form.d} onChange={set('d')} />
            </label>
            <label>
              Tipo
              <select value={form.t} onChange={set('t')}>
                {TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              Km
              <input inputMode="decimal" placeholder="42" value={form.km} onChange={set('km')} />
            </label>
            <label>
              Minutos
              <input inputMode="decimal" placeholder="90" value={form.min} onChange={set('min')} />
            </label>
            <label>
              Desnivel (m)
              <input inputMode="numeric" placeholder="450" value={form.desnivel} onChange={set('desnivel')} />
            </label>
            <label>
              Nota
              <input value={form.nota} onChange={set('nota')} maxLength={160} placeholder="Cómo te has sentido…" />
            </label>
            <button className="btn primary full">Guardar salida</button>
          </form>
        </section>

        <div className="sport-side">
          <section className="card">
            <h2>Semana {w}</h2>
            <p className="big-km">
              {nf(weekKm)} <small>km esta semana · {nf(Math.round(totalKm))} km en total</small>
            </p>
            <ul className="plain-list">
              {DAY_NAMES.map((name, i) => {
                const p = dayPlan(w, i);
                const dd = addDays(from, i);
                const done = rides.some((r) => r.d === dd);
                return p.bike ? (
                  <li key={name} className={`${done ? 'is-done' : ''} ${dd === d ? 'is-today' : ''}`}>
                    <b>{name}</b> <span>{p.bike}</span>
                    {done && <i className="done-mark">✓</i>}
                  </li>
                ) : null;
              })}
            </ul>
            {!DAY_NAMES.some((_, i) => dayPlan(w, i).bike) && (
              <p className="mute small">
                Tu plan no tiene bici. Si quieres que la incluya, en <a href="#plan">Plan → Rehacer mi plan</a> marca Ciclismo. Ejemplo de esta semana: {bikeSession(w, 'b')}.
              </p>
            )}
            <p className="mute small">Lo suave, de verdad suave (puedes hablar). Las series, fuertes pero aguantando todas igual.</p>
          </section>

          <section className="card">
            <h2>Historial</h2>
            <HistoryList
              empty="Aún no has apuntado ninguna salida."
              onRemove={(id) => removeItem('rides', id)}
              items={rides.map((r) => ({
                id: r.id,
                d: r.d,
                title: r.t,
                stats: [r.km && `${nf(r.km)} km`, r.min && `${nf(r.min)} min`, speed(r.km, r.min), r.desnivel && `+${nf(r.desnivel)} m`],
                note: r.nota
              }))}
            />
          </section>
        </div>
      </div>
    </>
  );
}
