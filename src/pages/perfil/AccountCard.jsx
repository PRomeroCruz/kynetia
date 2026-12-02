import { useState } from 'react';
import { useAccount } from '../../store/AccountContext.jsx';
import { useStore } from '../../store/StoreContext.jsx';
import { useConfirm } from '../../components/Confirm.jsx';

const STATUS = {
  saved: ['ok', 'Sincronizado'],
  saving: ['busy', 'Guardando…'],
  offline: ['warn', 'Sin conexión: se subirá al volver'],
  error: ['bad', 'No se ha podido sincronizar'],
  idle: ['busy', 'Conectando…']
};

const when = (d) => (d ? new Date(d).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');

/* Cuenta: sesión, sincronización, contraseña y borrar la cuenta */
export default function AccountCard() {
  const { user, server, sync, logout, syncNow, changePassword, deleteAccount } = useAccount();
  const { notify } = useStore();
  const confirm = useConfirm();
  const [pw, setPw] = useState(null); // null | { current, next }
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!user) {
    return (
      <section className="card account-card">
        <h2>Tu cuenta</h2>
        <p className="mute small">
          {server === 'none'
            ? 'Ahora mismo Kynetia funciona sin servidor: tus datos se guardan solo en este dispositivo.'
            : 'Crea una cuenta gratis para tener tus datos en el móvil y en el ordenador, y no perderlos nunca.'}
        </p>
        {server !== 'none' && (
          <a className="btn primary" href="#acceso">
            Entrar o crear cuenta
          </a>
        )}
      </section>
    );
  }

  const [tone, label] = STATUS[sync.status] || STATUS.idle;

  async function onPassword(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await changePassword(pw.current, pw.next);
      setPw(null);
      notify('Contraseña cambiada. Se han cerrado tus otras sesiones.');
    } catch (err) {
      notify(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(e) {
    e.preventDefault();
    const ok = await confirm({
      title: '¿Borrar tu cuenta para siempre?',
      text: 'Se borran tu cuenta y todos tus entrenos, comidas, medidas y objetivos. No se puede deshacer.',
      ok: 'Sí, borrar mi cuenta',
      danger: true
    });
    if (!ok) return;
    setBusy(true);
    try {
      await deleteAccount(del);
      setDel(null);
      notify('Cuenta borrada');
    } catch (err) {
      notify(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card account-card">
      <div className="row between">
        <h2 className="no-margin">Tu cuenta</h2>
        {user.role === 'admin' && <span className="chip gold">Administrador</span>}
      </div>
      <p className="account-mail">{user.email}</p>
      <div className={`sync-line ${tone}`}>
        <i aria-hidden="true" />
        <span className="grow">
          {label}
          {sync.status === 'saved' && sync.at && <small className="mute"> · {when(sync.at)}</small>}
        </span>
        <button type="button" className="btn small-btn" onClick={syncNow}>
          Sincronizar ahora
        </button>
      </div>

      {pw ? (
        <form className="form" onSubmit={onPassword}>
          <label>
            Contraseña actual
            <input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required />
          </label>
          <label>
            Nueva contraseña
            <input type="password" autoComplete="new-password" minLength={8} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required />
          </label>
          <div className="row">
            <button className="btn primary" disabled={busy}>
              Cambiar contraseña
            </button>
            <button type="button" className="btn ghost" onClick={() => setPw(null)}>
              Cancelar
            </button>
          </div>
        </form>
      ) : del !== null ? (
        <form className="form" onSubmit={onDelete}>
          <p className="note">Se borra tu cuenta y todos tus datos. No se puede deshacer: si quieres conservarlos, descarga antes una copia o el Excel.</p>
          <label>
            Escribe tu contraseña para confirmar
            <input type="password" autoComplete="current-password" value={del} onChange={(e) => setDel(e.target.value)} required />
          </label>
          <div className="row">
            <button className="btn danger" disabled={busy}>
              Borrar mi cuenta
            </button>
            <button type="button" className="btn ghost" onClick={() => setDel(null)}>
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <div className="account-actions">
          <button type="button" className="btn full-btn" onClick={() => setPw({ current: '', next: '' })}>
            Cambiar contraseña
          </button>
          <button type="button" className="btn" onClick={() => logout().then(() => notify('Sesión cerrada')).catch((e) => notify(e.message))}>
            Cerrar sesión
          </button>
          <button type="button" className="btn danger-outline" onClick={() => setDel('')}>
            Borrar cuenta
          </button>
        </div>
      )}
    </section>
  );
}
