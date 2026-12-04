import { DAY_KEY, DAY_RANGE } from '../lib/generator.js';
import { OTHER_SPORTS } from '../data/sports.js';
import CenterPicker from './CenterPicker.jsx';

const LABEL = { gym: 'Gimnasio', run: 'Correr', bike: 'Ciclismo', swim: 'Natación', hyrox: 'HYROX (estaciones)', other: 'Otro deporte' };
const HINT = {
  gym: 'Rutinas de fuerza',
  run: '1 = solo la tirada larga',
  bike: '1 = solo la salida larga',
  swim: 'Técnica, series y continuo (se repiten)',
  hyrox: 'Circuito de estaciones, en días de gimnasio o libres',
  other: 'Elige cuál'
};

/* Cuántos días a la semana de cada deporte elegido */
export default function SportDays({ sports, cfg, onChange }) {
  const list = ['gym', 'run', 'bike', 'swim', 'hyrox', 'other'].filter((s) => sports.includes(s));
  const total = list.reduce((a, s) => a + (cfg[DAY_KEY[s]] || 0), 0);
  return (
    <div className="sport-days">
      {list.map((s) => {
        const [lo, hi] = DAY_RANGE[s];
        const v = cfg[DAY_KEY[s]] || null; // sin elegir: ninguno marcado
        return (
          <div key={s} className="sport-days-row">
            <span className="sport-days-name">
              <b>{LABEL[s]}</b>
              {s === 'other' ? (
                <span className="sport-days-select">
                  <CenterPicker
                    value={cfg.otherSport}
                    options={Object.entries(OTHER_SPORTS)
                      .filter(([k]) => k !== 'otro')
                      .map(([k, o]) => [k, o.n, o.tip])}
                    label="Deporte"
                    placeholder="Elige el deporte"
                    onChange={(v) => onChange({ ...cfg, otherSport: v })}
                    title="¿Qué otro deporte haces?"
                  />
                </span>
              ) : (
                <small>{HINT[s]}</small>
              )}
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
      {list.includes('gym') && list.includes('hyrox') && (cfg.days || 2) + (cfg.hyroxDays || 1) > 6 && (
        <p className="sport-days-total">Gimnasio y estaciones HYROX suman más de 6 días: algunos días de gimnasio pasan a ser de estaciones (siempre te quedan al menos 2 de gimnasio).</p>
      )}
      <p className={`sport-days-total ${total > 9 ? 'warn' : ''}`}>
        {total} sesiones a la semana{total > 9 ? ': es mucho; algunos días harás dos cosas. Si te cuesta recuperar, baja alguna.' : '. Los días que coincidan dos deportes, el plan los separa lo mejor posible.'}
      </p>
    </div>
  );
}
