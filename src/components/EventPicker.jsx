import { EVENT_TYPES, addDays, today } from '../lib/dates.js';

/* Elegir la prueba que preparas y su fecha (el plan de 20 semanas acaba ese día) */
export default function EventPicker({ value, onChange }) {
  const v = value || {};
  const set = (patch) => onChange({ ...v, ...patch });
  const soon = v.fecha && v.fecha < addDays(today(), 8 * 7);
  return (
    <div className="event-picker">
      <div className="chip-pick">
        {Object.entries(EVENT_TYPES).map(([id, l]) => (
          <button
            key={id}
            type="button"
            aria-pressed={v.tipo === id}
            className={v.tipo === id ? 'on' : ''}
            onClick={() => set({ tipo: id, nombre: id === 'hyrox' ? v.nombre || 'HYROX' : id === 'otra' ? '' : EVENT_TYPES[id] })}
          >
            {l}
          </button>
        ))}
      </div>
      {v.tipo && v.tipo !== 'ninguna' && (
        <div className="form form-grid">
          <label>
            Nombre de la prueba
            <input value={v.nombre || ''} maxLength={40} placeholder="Ej.: Media de Sevilla" onChange={(e) => set({ nombre: e.target.value })} />
          </label>
          <label>
            Fecha
            <input type="date" min={today()} value={v.fecha || ''} onChange={(e) => set({ fecha: e.target.value })} />
          </label>
        </div>
      )}
      {v.tipo === 'ninguna' && <p className="mute small">Entrenarás en ciclos de 20 semanas que empiezan esta semana: subes poco a poco, con semanas de descarga, y al acabar empiezas otro.</p>}
      {soon && <p className="note">Falta poco para la prueba: empezarás el plan a mitad, en la semana que corresponda.</p>}
    </div>
  );
}
