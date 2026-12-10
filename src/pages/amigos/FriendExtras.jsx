import { useState } from 'react';
import { api } from '../../lib/api.js';
import { addDays, dowOf, formatShort, today } from '../../lib/dates.js';
import { CHALLENGES, CHALLENGE_DAYS, challengeOptions } from '../../lib/friends.js';
import { SPORTS, sportsOf } from '../../lib/plan.js';
import { otherName } from '../../data/sports.js';
import { nf } from '../../lib/training.js';
import CenterPicker from '../../components/CenterPicker.jsx';

/* Lunes de cada una de las 8 semanas que se comparan */
const mondays = () => {
  const m = addDays(today(), -dowOf(today()));
  return Array.from({ length: 8 }, (_, i) => addDays(m, -7 * (7 - i)));
};

/**
 * Sesiones por semana, tú y tu amigo una al lado de la otra (últimas 8 semanas).
 * Al pasar el dedo o el ratón por una semana se ven los números exactos.
 */
export function WeekChart({ mine = [], theirs = [], name }) {
  const [hover, setHover] = useState(7);
  const weeks = mondays();
  const max = Math.max(1, ...mine, ...theirs);
  const first = name.split(' ')[0];
  const sumA = mine.reduce((a, b) => a + b, 0);
  const sumB = theirs.reduce((a, b) => a + b, 0);
  return (
    <div className="wk-chart">
      <div className="row between wk-head">
        <h3 className="section-label no-margin">Sesiones por semana</h3>
        <div className="wk-legend" aria-hidden="true">
          <span>
            <i className="me" /> Tú
          </span>
          <span>
            <i className="them" /> {first}
          </span>
        </div>
      </div>
      <p className="wk-read" aria-live="polite">
        {hover === 7 ? 'Esta semana' : `Semana del ${formatShort(weeks[hover])}`}: <b>Tú {mine[hover] ?? 0}</b> · {first} {theirs[hover] ?? 0}
        <span className="mute"> · en 8 semanas: tú {sumA}, {first} {sumB}</span>
      </p>
      <div className="wk-bars" role="img" aria-label={`Sesiones por semana en las últimas 8 semanas. Tú: ${mine.join(', ')}. ${name}: ${theirs.join(', ')}.`} onMouseLeave={() => setHover(7)}>
        {weeks.map((w, i) => (
          <button type="button" key={w} className={`wk-col ${hover === i ? 'on' : ''}`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => setHover(i)} aria-label={`Semana del ${formatShort(w)}: tú ${mine[i] ?? 0}, ${name} ${theirs[i] ?? 0}`}>
            <span className="wk-pair">
              <i className="me" style={{ height: `${((mine[i] || 0) / max) * 100}%`, animationDelay: `${i * 40}ms` }} />
              <i className="them" style={{ height: `${((theirs[i] || 0) / max) * 100}%`, animationDelay: `${i * 40 + 20}ms` }} />
            </span>
            <small>{i === 7 ? 'Esta' : formatShort(w).replace('.', '')}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

/* Retos con un amigo: proponer uno nuevo y ver el marcador de los que hay */
export function Challenges({ friend, list, shared, reload, notify }) {
  const opts = challengeOptions(shared);
  const [metric, setMetric] = useState(opts[0]?.[0] || 'sessions');
  const [days, setDays] = useState(7);
  const [busy, setBusy] = useState(false);
  const first = friend.name.split(' ')[0];
  const unit = (m, v) => {
    const u = CHALLENGES[m]?.unit;
    return `${nf(v)}${u ? ` ${u}` : ''}`;
  };

  async function create() {
    setBusy(true);
    try {
      await api('/friends/challenges', { method: 'POST', body: { to: friend.id, metric, days } });
      notify(`Reto enviado a ${first}: ${CHALLENGES[metric].n.toLowerCase()} en ${days} días`);
      reload();
    } catch (e) {
      notify(e.message);
    }
    setBusy(false);
  }
  async function remove(id) {
    try {
      await api(`/friends/challenges/${id}`, { method: 'DELETE' });
      reload();
    } catch (e) {
      notify(e.message);
    }
  }

  const d = today();
  return (
    <div className="chl">
      <h3 className="section-label">Retos</h3>
      {list.length > 0 && (
        <ul className="chl-list">
          {list.map((c) => {
            const max = Math.max(c.me, c.them) || 1;
            const left = Math.round((new Date(`${c.end}T12:00`) - new Date(`${d}T12:00`)) / 86400000) + 1;
            const lead = c.me === c.them ? 'Vais empatados' : c.me > c.them ? (c.done ? 'Has ganado' : 'Vas ganando') : c.done ? `Ha ganado ${first}` : `Va ganando ${first}`;
            return (
              <li key={c.id} className={c.done ? 'done' : ''}>
                <div className="row between">
                  <div>
                    <b>{CHALLENGES[c.metric]?.n || 'Reto'}</b>
                    <small className="mute block">
                      {formatShort(c.start)} – {formatShort(c.end)} · {c.done ? 'Terminado' : left === 1 ? 'Último día' : `Quedan ${left} días`}
                    </small>
                  </div>
                  <span className={`chl-lead ${c.me > c.them ? 'win' : ''}`}>{lead}</span>
                </div>
                <div className="chl-bars">
                  <span className="cmp-bar me">
                    <i style={{ width: `${(c.me / max) * 100}%` }} />
                    <small>Tú {unit(c.metric, c.me)}</small>
                  </span>
                  <span className="cmp-bar them">
                    <i style={{ width: `${(c.them / max) * 100}%` }} />
                    <small>
                      {first} {unit(c.metric, c.them)}
                    </small>
                  </span>
                </div>
                <button type="button" className="link-btn chl-del" onClick={() => remove(c.id)}>
                  {c.done ? 'Quitar' : 'Cancelar reto'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="chl-new">
        <div className="chl-field">
          <span>Reto</span>
          <CenterPicker inline value={metric} options={opts.map(([k, c]) => [k, c.n])} onChange={setMetric} label="Reto" title={`¿A qué retas a ${first}?`} />
        </div>
        <div className="chl-field">
          <span>Duración</span>
          <div className="chl-days" role="radiogroup" aria-label="Duración">
            {CHALLENGE_DAYS.map((n) => (
              <button key={n} type="button" role="radio" aria-checked={days === n} className={days === n ? 'on' : ''} onClick={() => setDays(n)}>
                {n} días
              </button>
            ))}
          </div>
        </div>
        <button type="button" className="btn primary chl-go" disabled={busy} onClick={create}>
          Retar a {first}
        </button>
      </div>
      <p className="mute small no-margin">Empieza hoy. Cuenta lo que apuntéis los dos en esos días.</p>
    </div>
  );
}

/* Qué ven tus amigos: puedes ocultar cualquiera de tus deportes */
export function SharePrivacy({ state, updateSettings }) {
  const mineAll = sportsOf(state).filter((k) => SPORTS[k]);
  const hidden = state.settings?.ocultarAmigos || [];
  const name = (k) => (k === 'other' ? otherName(state.plan?.config?.otherSport) || SPORTS.other : SPORTS[k]);
  const toggle = (k) => updateSettings({ ocultarAmigos: hidden.includes(k) ? hidden.filter((x) => x !== k) : [...hidden, k] });
  return (
    <div className="share-priv">
      <p className="eyebrow">Qué ven tus amigos</p>
      <div className="chip-pick">
        {mineAll.map((k) => (
          <button key={k} type="button" aria-pressed={!hidden.includes(k)} className={hidden.includes(k) ? '' : 'on'} onClick={() => toggle(k)}>
            {name(k)}
          </button>
        ))}
      </div>
      <p className="mute small no-margin">{hidden.length ? 'Lo que desmarques no lo verá nadie, ni entrará en las comparaciones.' : 'Toca un deporte para dejar de compartirlo.'}</p>
    </div>
  );
}
