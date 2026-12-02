import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import { phraseOfDay } from '../data/phrases.js';
import { useStore } from '../store/StoreContext.jsx';
import { EVENT, HYROX_DATE, START, diffDays, greeting, today, weekOf } from '../lib/dates.js';

export default function Inicio() {
  const { state } = useStore();
  const [offset, setOffset] = useState(0);
  const d = today();
  const phrase = phraseOfDay(offset);
  const week = weekOf(d);
  const daysLeft = Math.max(0, diffDays(d, HYROX_DATE));

  return (
    <section className="intro">
      <div className="intro-in">
        <p className="hello">
          {greeting()}
          {state.settings.nombre ? `, ${state.settings.nombre}` : ''}
        </p>
        {/* key hace que la animación se repita al cambiar de frase */}
        <h1 key={offset} className="phrase">{phrase}</h1>
        <p className="sub">
          {week >= 1 && week <= 20 && (
            <>
              Semana <b>{week}</b> de 20 ·{' '}
            </>
          )}
          <b>{daysLeft}</b> {EVENT.real ? `días para ${EVENT.nombre}` : 'días para terminar el ciclo'}
        </p>
        <button className="ghost-pill" type="button" onClick={() => setOffset((o) => o + 1)}>
          Otra frase
        </button>
      </div>
      <a className="down" href="#hoy" aria-label="Ir a la misión de hoy">
        <Icon name="abajo" />
      </a>
    </section>
  );
}
