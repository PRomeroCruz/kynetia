import { DAY_KEY, DAY_RANGE } from '../lib/generator.js';

const LABEL = { gym: 'Gimnasio', run: 'Correr', bike: 'Ciclismo', swim: 'Natación', hyrox: 'HYROX (estaciones)' };
const HINT = {
  gym: 'Rutinas de fuerza',
  run: '1 = solo la tirada larga',
  bike: '1 = solo la salida larga',
  swim: 'Técnica, series y continuo',
  hyrox: 'Circuito de estaciones'
};

/* Cuántos días a la semana de cada deporte elegido */
export default function SportDays({ sports, cfg, onChange }) {
  const list = ['gym', 'run', 'bike', 'swim', 'hyrox'].filter((s) => sports.includes(s));
  const total = list.reduce((a, s) => a + (cfg[DAY_KEY[s]] || DAY_RANGE[s][0]), 0);
  return (
    <div className="sport-days">
      {list.map((s) => {
        const [lo, hi] = DAY_RANGE[s];
        const v = cfg[DAY_KEY[s]] || lo;
        return (
          <div key={s} className="sport-days-row">
            <span className="sport-days-name">
              <b>{LABEL[s]}</b>
              <small>{HINT[s]}</small>
            </span>
            <div className="seg-row compact" role="radiogroup" aria-label={`Días de ${LABEL[s]} a la semana`}>
              {Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((n) => (
                <button key={n} type="button" role="radio" aria-checked={v === n} className={v === n ? 'on' : ''} onClick={() => onChange({ ...cfg, [DAY_KEY[s]]: n })}>
                  {n}
                </button>
              ))}
            </div>
          </div>
        );
      })}
      <p className={`sport-days-total ${total > 9 ? 'warn' : ''}`}>
        {total} sesiones a la semana{total > 9 ? ': es mucho; algunos días harás dos cosas. Si te cuesta recuperar, baja alguna.' : '. Los días que coincidan dos deportes, el plan los separa lo mejor posible.'}
      </p>
    </div>
  );
}
