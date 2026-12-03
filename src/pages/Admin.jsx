import { useCallback, useEffect, useState } from 'react';
import Icon from '../components/Icon.jsx';
import BarChart from '../components/BarChart.jsx';
import { useConfirm } from '../components/Confirm.jsx';
import { api } from '../lib/api.js';
import { useAccount } from '../store/AccountContext.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { formatShort } from '../lib/dates.js';

const nf = (n) => Number(n || 0).toLocaleString('es-ES', { maximumFractionDigits: 1 });

/* Presencia: en línea (pulso en los últimos 2 min) o cuándo se le vio por última vez */
const ONLINE_MS = 2 * 60000;
const seen = (d) => {
  if (!d) return { on: false, text: 'Nunca' };
  const ms = Date.now() - new Date(d);
  if (ms < ONLINE_MS) return { on: true, text: 'En línea' };
  const min = Math.round(ms / 60000);
  if (min < 60) return { on: false, text: `Hace ${min} min` };
  if (min < 1440) return { on: false, text: `Hace ${Math.round(min / 60)} h` };
  const days = Math.round(min / 1440);
  return { on: false, text: days === 1 ? 'Ayer' : `Hace ${days} días` };
};

export default function Admin() {
  const { user } = useAccount();
  const { notify } = useStore();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const ask = useConfirm();
  const [temp, setTemp] = useState(null); // { name, pass }

  const loadUsers = useCallback(
    (query = '') =>
      api(`/admin/users?q=${encodeURIComponent(query)}`)
        .then((r) => setUsers(r.users))
        .catch((e) => setError(e.message)),
    []
  );

  useEffect(() => {
    if (user?.role !== 'admin') return;
    api('/admin/stats')
      .then(setStats)
      .catch((e) => setError(e.message));
    loadUsers();
  }, [user, loadUsers]);

  useEffect(() => {
    if (user?.role !== 'admin') return undefined;
    const id = setTimeout(() => loadUsers(q), 250);
    return () => clearTimeout(id);
  }, [q, user, loadUsers]);

  if (!user || user.role !== 'admin') {
    return (
      <section className="card">
        <h2>Solo para administradores</h2>
        <p className="mute">Entra con una cuenta de administrador para ver el panel.</p>
        <a className="btn primary" href="#acceso">
          Entrar
        </a>
      </section>
    );
  }

  async function act(u, patch, msg) {
    try {
      const r = await api(`/admin/users/${u.id}`, { method: 'PATCH', body: patch });
      setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, ...r.user } : x)));
      notify(msg);
    } catch (e) {
      notify(e.message);
    }
  }

  async function tempPassword(u) {
    try {
      const r = await api(`/admin/users/${u.id}`, { method: 'PATCH', body: { resetPassword: true } });
      setTemp({ name: u.name, email: u.email, pass: r.tempPassword });
    } catch (e) {
      notify(e.message);
    }
  }

  async function remove(u) {
    const ok = await ask({ title: `¿Borrar la cuenta de ${u.name}?`, text: `Se borran su cuenta (${u.email}) y todos sus datos. No se puede deshacer.`, ok: 'Borrar cuenta', danger: true });
    if (!ok) return;
    try {
      await api(`/admin/users/${u.id}`, { method: 'DELETE' });
      setUsers((list) => list.filter((x) => x.id !== u.id));
      notify(`Cuenta de ${u.name} borrada`);
    } catch (e) {
      notify(e.message);
    }
  }

  const t = stats?.totals;
  const kpis = t
    ? [
        ['perfil', 'Usuarios', t.users, `${t.new_users} nuevos esta semana`],
        ['cronometro', 'En línea ahora', t.online_users ?? 0, 'con la app abierta'],
        ['fuego', 'Activos (7 días)', t.active_users, t.users ? `${Math.round((t.active_users / t.users) * 100)} % del total` : ''],
        ['pesa', 'Sesiones registradas', t.workouts, `${nf(t.tonnes)} t levantadas`],
        ['ruta', 'Km corridos', nf(t.km), `${t.food_days} días de comida apuntados`]
      ]
    : [];
  const week = (w) => formatShort(w.week);

  return (
    <div className="page">
      {error && <p className="note">{error}</p>}

      <section className="kpi-grid">
        {kpis.map(([icon, label, value, sub]) => (
          <div key={label} className="kpi">
            <span className="kpi-icon">
              <Icon name={icon} size={18} />
            </span>
            <b>{value}</b>
            <small>{label}</small>
            <small className="mute">{sub}</small>
          </div>
        ))}
      </section>

      {stats && (
        <div className="grid-2">
          <section className="card">
            <h2>Altas por semana</h2>
            <BarChart data={stats.weekly.map((w, i, a) => ({ label: week(w), title: `Semana del ${week(w)}`, v: w.signups, current: i === a.length - 1 }))} unit="usuarios" />
          </section>
          <section className="card">
            <h2>Sesiones por semana</h2>
            <BarChart data={stats.weekly.map((w, i, a) => ({ label: week(w), title: `Semana del ${week(w)}`, v: w.workouts, current: i === a.length - 1 }))} unit="sesiones" />
          </section>
        </div>
      )}

      {stats?.exercises.length > 0 && (
        <section className="card">
          <h2>Ejercicios más usados</h2>
          <ol className="records">
            {stats.exercises.map((x, i) => (
              <li key={x.exercise}>
                <span className="rank">{i + 1}</span>
                <span className="grow">
                  <b>{x.exercise}</b>
                  <small className="mute block">
                    {x.users} {x.users === 1 ? 'usuario' : 'usuarios'}
                  </small>
                </span>
                <span className="num accent-num">
                  {x.sets} {x.sets === 1 ? "serie" : "series"}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {temp && (
        <section className="card temp-pass">
          <div className="row between">
            <div>
              <h2 className="no-margin">Contraseña temporal de {temp.name}</h2>
              <p className="mute small no-margin">Dásela a {temp.email} por un canal seguro. Que la cambie al entrar (Perfil → Datos y copia → Cambiar contraseña). Sus sesiones abiertas se han cerrado.</p>
            </div>
            <button type="button" className="btn ghost small-btn" onClick={() => setTemp(null)}>
              Cerrar
            </button>
          </div>
          <div className="row">
            <code className="temp-code">{temp.pass}</code>
            <button type="button" className="btn small-btn" onClick={() => navigator.clipboard?.writeText(temp.pass).then(() => notify('Copiada'))}>
              Copiar
            </button>
          </div>
        </section>
      )}

      <section className="card">
        <div className="row between">
          <h2 className="no-margin">Usuarios</h2>
          <input type="search" className="admin-search" placeholder="Buscar por nombre o correo" aria-label="Buscar usuarios" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="table-wrap">
          <table className="users-table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Rol</th>
                <th className="num">Sesiones</th>
                <th className="num">Km</th>
                <th>Alta</th>
                <th>Última vez</th>
                <th aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const me = u.id === user.id;
                return (
                  <tr key={u.id} className={u.blocked ? 'is-blocked' : ''}>
                    <td data-label="Usuario">
                      <b>{u.name}</b>
                      {me && <span className="pill">Tú</span>}
                      <small className="mute block">{u.email}</small>
                    </td>
                    <td data-label="Rol">
                      <span className={`chip ${u.role === 'admin' ? 'gold' : ''}`}>{u.role === 'admin' ? 'Admin' : 'Usuario'}</span>
                      {u.blocked && <span className="chip danger-chip">Bloqueado</span>}
                    </td>
                    <td data-label="Sesiones" className="num">
                      {u.workouts}
                    </td>
                    <td data-label="Km" className="num">
                      {nf(u.km)}
                    </td>
                    <td data-label="Alta">{formatShort(String(u.created_at).slice(0, 10))}</td>
                    <td data-label="Última vez">
                      <span className={`presence ${seen(u.last_seen_at).on ? 'on' : ''}`} title={u.last_seen_at ? new Date(u.last_seen_at).toLocaleString('es-ES') : 'Nunca ha entrado'}>
                        <i aria-hidden="true" />
                        {seen(u.last_seen_at).text}
                      </span>
                    </td>
                    <td className="actions">
                      {!me && (
                        <>
                          <button type="button" className="btn small-btn" onClick={() => act(u, { role: u.role === 'admin' ? 'user' : 'admin' }, u.role === 'admin' ? 'Ya no es administrador' : 'Ahora es administrador')}>
                            {u.role === 'admin' ? 'Quitar admin' : 'Hacer admin'}
                          </button>
                          <button type="button" className="btn small-btn" onClick={() => act(u, { blocked: !u.blocked }, u.blocked ? 'Cuenta desbloqueada' : 'Cuenta bloqueada')}>
                            {u.blocked ? 'Desbloquear' : 'Bloquear'}
                          </button>
                          <button type="button" className="btn small-btn" onClick={() => tempPassword(u)} title="Si ha olvidado la contraseña">
                            Contraseña
                          </button>
                          <button type="button" className="btn small-btn danger-outline" onClick={() => remove(u)}>
                            Borrar
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!users.length && <p className="mute">No hay usuarios que coincidan.</p>}
        </div>
      </section>
    </div>
  );
}
