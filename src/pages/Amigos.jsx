import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { useAccount } from '../store/AccountContext.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { useConfirm } from '../components/Confirm.jsx';
import { initials } from '../lib/image.js';
import { compare, fmtMinutes, friendStats } from '../lib/friends.js';
import { SPORTS } from '../lib/plan.js';
import { otherName } from '../data/sports.js';
import { nf } from '../lib/training.js';
import { Challenges, SharePrivacy, WeekChart } from './amigos/FriendExtras.jsx';

/* Iniciales del amigo sobre el degradado de la marca */
const Avatar = ({ name, size = 36 }) => (
  <span className="avatar-img" style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden="true">
    {initials(name)}
  </span>
);

/* Cómo se ve cada valor de la comparación */
function show(v, unit) {
  if (v == null) return '—';
  if (unit === 'time') return fmtMinutes(v);
  if (unit === 'pace') return `${fmtMinutes(v)} /km`;
  if (unit === 'pace100') return `${fmtMinutes(v)} /100 m`;
  if (unit === 'días') return `${nf(v)} ${v === 1 ? 'día' : 'días'}`;
  return `${nf(v)}${unit ? ` ${unit}` : ''}`;
}

const seenText = (d) => {
  if (!d) return '';
  const min = Math.round((Date.now() - new Date(d)) / 60000);
  if (min < 1) return 'Hace un momento';
  if (min < 60) return `Hace ${min} min`;
  if (min < 1440) return `Hace ${Math.round(min / 60)} h`;
  const days = Math.round(min / 1440);
  return `Hace ${days} ${days === 1 ? 'día' : 'días'}`;
};

/**
 * Amigos: añade a tus amigos con su código (o su correo) y compara
 * entrenos, kilómetros, tiempos y marcas de fuerza.
 */
export default function Amigos() {
  const { user } = useAccount();
  const { state, notify, updateSettings } = useStore();
  const ask = useConfirm();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [to, setTo] = useState('');
  const [sel, setSel] = useState(null);
  const mine = useMemo(() => friendStats(state), [state]);

  const load = useCallback(async () => {
    try {
      const r = await api('/friends');
      setData(r);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);
  // Se actualiza solo: al abrir, cuando cambia algo de tus amigos (llega con el pulso) y cada 20 s
  const [, tick] = useState(0);
  useEffect(() => {
    if (!user) return undefined;
    load();
    const onChange = () => load();
    window.addEventListener('kynetia-friends', onChange);
    window.addEventListener('focus', onChange);
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') load();
      tick((n) => n + 1);
    }, 20000);
    return () => {
      window.removeEventListener('kynetia-friends', onChange);
      window.removeEventListener('focus', onChange);
      clearInterval(id);
    };
  }, [user, load]);
  // Conectado / desconectado al momento, con el pulso de la app
  const { friendsLive } = useAccount();
  const onlineNow = new Set((friendsLive?.online || []).map((x) => x.id));

  if (!user)
    return (
      <div className="page">
        <section className="card">
          <h2>Amigos</h2>
          <p className="mute">Para añadir amigos y compararte con ellos necesitas entrar con tu cuenta.</p>
          <a className="btn primary" href="#acceso">
            Entrar o crear cuenta
          </a>
        </section>
      </div>
    );

  async function invite(e) {
    e.preventDefault();
    if (!to.trim()) return;
    try {
      const r = await api('/friends', { method: 'POST', body: { to } });
      notify(r.accepted ? `¡${r.name} y tú ya sois amigos!` : `Invitación enviada a ${r.name}`);
      setTo('');
      load();
    } catch (err) {
      notify(err.message);
    }
  }
  const accept = async (f) => {
    try {
      await api(`/friends/${f.id}/accept`, { method: 'POST' });
      notify(`¡${f.name} y tú ya sois amigos!`);
      setSel(f.id);
      load();
    } catch (err) {
      notify(err.message);
    }
  };
  const remove = async (f, kind) => {
    if (kind === 'friend') {
      const ok = await ask({ title: `¿Quitar a ${f.name} de tus amigos?`, text: 'Dejaréis de ver vuestros resúmenes. Podéis volver a añadiros cuando queráis.', ok: 'Quitar', danger: true });
      if (!ok) return;
    }
    try {
      await api(`/friends/${f.id}`, { method: 'DELETE' });
      if (sel === f.id) setSel(null);
      load();
    } catch (err) {
      notify(err.message);
    }
  };
  const share = async () => {
    const text = `Añádeme en Kynetia para comparar entrenos: mi código es ${data.code}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Kynetia', text, url: window.location.origin });
      else {
        await navigator.clipboard.writeText(data.code);
        notify('Código copiado');
      }
    } catch {
      /* compartir cancelado */
    }
  };

  const friend = data?.friends.find((f) => f.id === sel) || null;
  const cmp = friend?.stats ? compare(mine, friend.stats) : { shared: [], sections: [], lifts: [], wins: 0, losses: 0 };
  const { lifts, wins, losses } = cmp;
  const sportName = (k) => (k === 'other' ? otherName(mine.otherKey) : SPORTS[k]);
  const sharedText = (st) => {
    const sh = st ? compare(mine, st).shared : [];
    return sh.length ? `Compartís ${sh.map(sportName).join(', ').toLowerCase()}` : 'No compartís deporte';
  };

  return (
    <div className="page">
      <div className="friends-top">
        <section className="card friend-code">
          <p className="eyebrow">Tu código de amigo</p>
          <div className="friend-code-row">
            <b>{data?.code || '……'}</b>
            <button type="button" className="btn small-btn" disabled={!data} onClick={share}>
              Compartir
            </button>
          </div>
          <p className="mute small">Pásaselo a quien quieras: con él te puede añadir. Tus amigos solo ven tu resumen de entreno, nunca tu peso, tu comida ni tus notas.</p>
          <SharePrivacy state={state} updateSettings={updateSettings} />
        </section>
        <section className="card">
          <p className="eyebrow">Añadir un amigo</p>
          <form className="friend-add" onSubmit={invite}>
            <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="Código (KYN-…) o correo de su cuenta" aria-label="Código o correo de tu amigo" maxLength={120} />
            <button className="btn primary">Invitar</button>
          </form>
          <p className="mute small">Cuando acepte, aparecerá en tu lista y podréis compararos.</p>
        </section>
      </div>

      {error && <p className="note">{error}</p>}

      {data?.incoming.length > 0 && (
        <section className="card">
          <h2>Te quieren añadir</h2>
          <ul className="friend-reqs">
            {data.incoming.map((f) => (
              <li key={f.id}>
                <Avatar name={f.name} size={36} />
                <b className="grow">{f.name}</b>
                <button type="button" className="btn small-btn primary" onClick={() => accept(f)}>
                  Aceptar
                </button>
                <button type="button" className="btn small-btn ghost" onClick={() => remove(f)}>
                  Rechazar
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data && !data.friends.length ? (
        <section className="card friends-empty">
          <h2>Aún no tienes amigos aquí</h2>
          <p className="mute">Comparte tu código o invita a alguien con el suyo. Podréis compararos en los deportes que hagáis los dos: gimnasio, carrera, bici, natación, HYROX…</p>
          {data.outgoing.length > 0 && <p className="small">Invitaciones enviadas: {data.outgoing.map((f) => f.name).join(', ')}.</p>}
        </section>
      ) : (
        data && (
          <div className="friends-one">
            <section className="card friends-list">
              <h2>Tus amigos</h2>
              <ul>
                {data.friends.map((f) => (
                  <li key={f.id}>
                    <button type="button" className={`friend-item ${sel === f.id ? 'on' : ''}`} aria-expanded={sel === f.id} aria-controls={`cmp-${f.id}`} onClick={() => setSel(sel === f.id ? null : f.id)}>
                      <Avatar name={f.name} size={38} />
                      <span className="grow">
                        <b>{f.name}</b>
                        <small className={onlineNow.has(f.id) ? 'online' : ''}>
                          {onlineNow.has(f.id) ? 'En línea' : seenText(f.seen) || 'Sin conectarse aún'} · {sharedText(f.stats)}
                        </small>
                      </span>
                      <span className="friend-cta">{sel === f.id ? 'Ocultar' : 'Compararme'}</span>
                    </button>
                  {sel === f.id && friend && (
                    <div className="friend-compare" id={`cmp-${f.id}`}>
                      <div className="row between">
                        <div>
                          <p className="eyebrow">Tú contra {friend.name}</p>
                          <h2 className="no-margin">{!cmp.shared.length ? 'Sin deportes en común' : wins > losses ? 'Vas ganando' : wins < losses ? `Gana ${friend.name}` : 'Empate'}</h2>
                          {cmp.shared.length > 0 && (
                            <p className="mute small no-margin">
                              Ganas en {wins} · {friend.name} gana en {losses}
                            </p>
                          )}
                        </div>
                        <button type="button" className="btn small-btn ghost" onClick={() => remove(friend, 'friend')}>
                          Quitar amigo
                        </button>
                      </div>

                      {!cmp.shared.length ? (
                        <p className="note cmp-none">No hacéis ningún deporte en común, así que no hay nada que comparar. Cuando los dos tengáis el mismo deporte en vuestro plan, aquí saldrá la comparación.</p>
                      ) : (
                        <>
                          <div className="cmp-shared">
                            {cmp.shared.map((k) => (
                              <span key={k} className="chip">
                                {sportName(k)}
                              </span>
                            ))}
                          </div>
                          {friend.stats.general?.weeks && <WeekChart mine={mine.general.weeks} theirs={friend.stats.general.weeks} name={friend.name} />}
                          <div className="cmp-sections">
                            {cmp.sections.map((sec) => (
                              <div key={sec.id} className="cmp-table" role="table" aria-label={`${sec.title}: tú contra ${friend.name}`}>
                                <div className="cmp-row cmp-head" role="row">
                                  <span role="columnheader">Tú</span>
                                  <span role="columnheader" className="cmp-sec-title">
                                    {sec.title}
                                  </span>
                                  <span role="columnheader">{friend.name}</span>
                                </div>
                                {sec.rows.map((r) => (
                                  <div key={r.k} className="cmp-row" role="row">
                                    <b role="cell" className={r.w === 1 ? 'win' : ''}>
                                      {show(r.a, r.unit)}
                                    </b>
                                    <span role="cell" className="cmp-label">
                                      {r.label}
                                    </span>
                                    <b role="cell" className={r.w === -1 ? 'win' : ''}>
                                      {show(r.b, r.unit)}
                                    </b>
                                  </div>
                                ))}
                              </div>
                            ))}
                          </div>
                          {cmp.shared.includes('gym') && (
                            <>
                              <h3 className="section-label">Fuerza (1RM estimado)</h3>
                              {lifts.length ? (
                                <ul className="cmp-lifts">
                                  {lifts.slice(0, 8).map((l) => {
                                    const max = Math.max(l.mine, l.theirs) || 1;
                                    return (
                                      <li key={l.n}>
                                        <span className="cmp-lift-name">{l.n}</span>
                                        <span className="cmp-bars">
                                          <span className={`cmp-bar me ${l.mine >= l.theirs ? 'lead' : ''}`}>
                                            <i style={{ width: `${(l.mine / max) * 100}%` }} />
                                            <small>Tú {nf(l.mine)} kg</small>
                                          </span>
                                          <span className={`cmp-bar them ${l.theirs >= l.mine ? 'lead' : ''}`}>
                                            <i style={{ width: `${(l.theirs / max) * 100}%` }} />
                                            <small>
                                              {friend.name} {nf(l.theirs)} kg
                                            </small>
                                          </span>
                                        </span>
                                      </li>
                                    );
                                  })}
                                </ul>
                              ) : (
                                <p className="mute small">Cuando hayáis hecho los dos el mismo ejercicio con peso, aquí veréis quién levanta más.</p>
                              )}
                            </>
                          )}
                          <Challenges friend={friend} shared={cmp.shared} list={(data.challenges || []).filter((c) => c.friend === friend.id)} reload={load} notify={notify} />
                        </>
                      )}
                    </div>
                  )}
                  </li>
                ))}
              </ul>
              {data.outgoing.length > 0 && (
                <div className="friend-out">
                  <p className="eyebrow">Esperando respuesta</p>
                  {data.outgoing.map((f) => (
                    <div key={f.id} className="row between">
                      <span>{f.name}</span>
                      <button type="button" className="link-btn" onClick={() => remove(f)}>
                        Cancelar
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

          </div>
        )
      )}
    </div>
  );
}
