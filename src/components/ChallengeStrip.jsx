import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { useAccount } from '../store/AccountContext.jsx';
import { CHALLENGES } from '../lib/friends.js';
import { nf } from '../lib/training.js';
import { today } from '../lib/dates.js';

/* Hoy: cómo van tus retos con amigos (solo los que siguen en marcha) */
export default function ChallengeStrip() {
  const { user, friendsLive } = useAccount();
  const [data, setData] = useState(null);
  const sig = friendsLive?.sig;

  useEffect(() => {
    if (!user) return undefined;
    let alive = true;
    api('/friends')
      .then((j) => alive && setData(j))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user, sig]);

  const names = Object.fromEntries((data?.friends || []).map((f) => [f.id, f.name.split(' ')[0]]));
  const live = (data?.challenges || []).filter((c) => !c.done && names[c.friend]);
  if (!live.length) return null;
  const d = today();
  return (
    <a className="card chl-strip" href="#amigos" aria-label="Tus retos con amigos">
      <p className="eyebrow no-margin">{live.length === 1 ? 'Tu reto' : `Tus ${live.length} retos`}</p>
      <ul>
        {live.slice(0, 3).map((c) => {
          const u = CHALLENGES[c.metric]?.unit;
          const v = (x) => `${nf(x)}${u ? ` ${u}` : ''}`;
          const left = Math.round((new Date(`${c.end}T12:00`) - new Date(`${d}T12:00`)) / 86400000) + 1;
          const who = names[c.friend];
          const lead = c.me === c.them ? `Empatas con ${who}` : c.me > c.them ? `Vas ganando a ${who}` : `${who} va por delante`;
          return (
            <li key={c.id}>
              <b className={c.me > c.them ? 'win' : ''}>{lead}</b>
              <span>
                {CHALLENGES[c.metric]?.n}: tú {v(c.me)} · {who} {v(c.them)}
              </span>
              <small>{left === 1 ? 'Último día' : `Quedan ${left} días`}</small>
            </li>
          );
        })}
      </ul>
    </a>
  );
}
