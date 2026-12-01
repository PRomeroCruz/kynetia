import { useState } from 'react';
import { PLATES, SIZES } from '../../data/foods.js';

export default function HomePlates({ onAdd }) {
  const [size, setSize] = useState(1);
  const [, factor] = SIZES[size];

  return (
    <>
      <p className="mute small">Para la comida de casa: elige el plato y el tamaño. Es una estimación de un plato casero típico, sin pesar nada.</p>
      <div className="tabs tabs-sm" role="radiogroup" aria-label="Tamaño del plato">
        {SIZES.map(([n], i) => (
          <button key={n} type="button" role="radio" aria-checked={size === i} className={size === i ? 'on' : ''} onClick={() => setSize(i)}>
            {n}
          </button>
        ))}
      </div>
      <div className="plates">
        {PLATES.map(([n, k, p, c, f]) => (
          <button
            key={n}
            type="button"
            className="plate"
            onClick={() =>
              onAdd({ n: `${n} (${SIZES[size][0].toLowerCase()})`, g: null, src: 'plate', k: k * factor, p: p * factor, c: c * factor, f: f * factor }, n)
            }
          >
            <b>{n}</b>
            <small>
              {Math.round(k * factor)} kcal · P {Math.round(p * factor)} g
            </small>
          </button>
        ))}
      </div>
    </>
  );
}
