import { useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { formatShort, today } from '../../lib/dates.js';
import { currentWeight } from '../../lib/nutrition.js';
import { toNum } from '../../lib/training.js';

/* Medidas corporales: el peso en kg y el resto en cm */
export const MEASURES = [
  ['pecho', 'Pecho'],
  ['hombros', 'Hombros'],
  ['brazo', 'Brazo'],
  ['cintura', 'Cintura'],
  ['cadera', 'Cadera'],
  ['muslo', 'Muslo'],
  ['gemelo', 'Gemelo']
];

const nf = (n) => (n == null ? '—' : Number(n).toLocaleString('es-ES', { maximumFractionDigits: 1 }));

export default function Measures() {
  const { state, setState, setWeight, notify } = useStore();
  const list = [...(state.measures || [])].sort((a, b) => (a.d < b.d ? 1 : -1));
  const last = list[0] || {};
  const first = list[list.length - 1];
  const [d, setD] = useState(today());
  const [form, setForm] = useState({ peso: '' });
  const weightOf = (day) => state.body.find((b) => b.d === day)?.peso;

  function save(e) {
    e.preventDefault();
    const entry = { d };
    let any = false;
    MEASURES.forEach(([k]) => {
      const v = toNum(form[k]);
      if (v && v > 10 && v < 250) {
        entry[k] = Math.round(v * 10) / 10;
        any = true;
      }
    });
    const peso = toNum(form.peso);
    if (peso && peso > 30 && peso < 250) {
      setWeight(d, Math.round(peso * 10) / 10);
      any = true;
    }
    if (!any) return notify('Escribe al menos una medida');
    if (Object.keys(entry).length > 1) {
      setState((s) => {
        const prev = (s.measures || []).find((m) => m.d === d);
        const rest = (s.measures || []).filter((m) => m.d !== d);
        return { ...s, measures: [...rest, { id: prev?.id || `m${Date.now().toString(36)}`, ...prev, ...entry }] };
      });
    }
    setForm({ peso: '' });
    notify('Medidas guardadas');
  }

  const delta = (k) => (first && list.length > 1 && last[k] != null && first[k] != null ? last[k] - first[k] : null);

  return (
    <section className="card">
      <div className="row between">
        <div>
          <h2 className="no-margin">Medidas corporales</h2>
          <p className="mute small no-margin">Mídete cada 2-4 semanas, por la mañana y en el mismo sitio. Peso en kg, el resto en cm.</p>
        </div>
      </div>

      <form className="measure-form" onSubmit={save}>
        <div className="measure-row">
          <label className="measure">
            <span>Peso</span>
            <span className="unit-field">
              <input inputMode="decimal" placeholder={nf(currentWeight(state))} value={form.peso} onChange={(e) => setForm({ ...form, peso: e.target.value })} />
              <i>kg</i>
            </span>
          </label>
          {MEASURES.map(([k, label]) => (
            <label key={k} className="measure">
              <span>{label}</span>
              <span className="unit-field">
                <input inputMode="decimal" placeholder={last[k] != null ? nf(last[k]) : ''} value={form[k] || ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                <i>cm</i>
              </span>
            </label>
          ))}
        </div>
        <div className="measure-actions">
          <label className="measure-date">
            <span>Fecha</span>
            <input type="date" aria-label="Fecha de las medidas" value={d} max={today()} onChange={(e) => setD(e.target.value)} />
          </label>
          <button className="btn primary">Guardar medidas</button>
        </div>
      </form>

      {list.length > 0 && (
        <div className="table-wrap">
          <table className="measure-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th className="num">Peso (kg)</th>
                {MEASURES.map(([k, l]) => (
                  <th key={k} className="num">
                    {l} (cm)
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.slice(0, 8).map((m) => (
                <tr key={m.id}>
                  <td>{formatShort(m.d)}</td>
                  <td className="num">{nf(weightOf(m.d))}</td>
                  {MEASURES.map(([k]) => (
                    <td key={k} className="num">
                      {nf(m[k])}
                    </td>
                  ))}
                </tr>
              ))}
              {list.length > 1 && (
                <tr className="delta-row">
                  <td>Cambio desde el {formatShort(first.d)}</td>
                  <td className="num">—</td>
                  {MEASURES.map(([k]) => {
                    const v = delta(k);
                    // Cintura: bajar es bueno; el resto (músculo): subir es bueno
                    const good = v == null || v === 0 ? '' : (k === 'cintura' ? v < 0 : v > 0) ? 'pos-text' : 'neg-text';
                    return (
                      <td key={k} className={`num ${good}`}>
                        {v == null ? '—' : `${v > 0 ? '+' : ''}${nf(v)}`}
                      </td>
                    );
                  })}
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
