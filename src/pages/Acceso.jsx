import { useState } from 'react';
import Logo from '../components/Logo.jsx';
import Icon from '../components/Icon.jsx';
import { useAccount } from '../store/AccountContext.jsx';
import { useStore } from '../store/StoreContext.jsx';

const PERKS = [
  ['calendario', 'Tus datos en el móvil y en el ordenador, siempre iguales'],
  ['escudo', 'Copia segura en la nube: si cambias de móvil, no pierdes nada'],
  ['progreso', 'Tus entrenos, comidas y progreso, sincronizados solos']
];

export default function Acceso() {
  const { user, server, login, register, logout } = useAccount();
  const { notify } = useStore();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const u = mode === 'login' ? await login(form.email, form.password) : await register(form.name, form.email, form.password);
      notify(mode === 'login' ? `Hola de nuevo, ${u.name}` : `Cuenta creada. ¡Bienvenido, ${u.name}!`);
      window.location.hash = 'hoy';
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <aside className="auth-side">
        <a className="brand" href="#inicio">
          <Logo size={52} />
          <span className="wordmark">Kynetia</span>
        </a>
        <h1 className="auth-title">Entrena. Registra. Evoluciona.</h1>
        <ul className="perks">
          {PERKS.map(([icon, text]) => (
            <li key={text}>
              <span className="pal-icon">
                <Icon name={icon} size={16} />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </aside>

      <section className="auth-card card">
        {user ? (
          <>
            <h2>Ya has entrado</h2>
            <p className="mute">
              Estás como <b>{user.email}</b>.
            </p>
            <div className="row">
              <a className="btn primary" href="#hoy">
                Ir a Hoy
              </a>
              <button type="button" className="btn" onClick={() => logout()}>
                Cerrar sesión
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="tabs" role="tablist" aria-label="Acceso">
              {[
                ['login', 'Entrar'],
                ['register', 'Crear cuenta']
              ].map(([id, label]) => (
                <button key={id} type="button" role="tab" aria-selected={mode === id} className={mode === id ? 'on' : ''} onClick={() => { setMode(id); setError(''); }}>
                  {label}
                </button>
              ))}
            </div>

            {server === 'none' && (
              <p className="note">
                Ahora mismo no hay servidor conectado, así que Kynetia funciona solo en este dispositivo. Para tener cuentas, arranca la app con la base de datos configurada (mira el README).
              </p>
            )}

            <form className="form auth-form" onSubmit={submit}>
              {mode === 'register' && (
                <label>
                  Nombre
                  <input value={form.name} onChange={set('name')} autoComplete="given-name" maxLength={40} required />
                </label>
              )}
              <label>
                Correo
                <input type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
              </label>
              <label>
                Contraseña
                <span className="pw-field">
                  <input
                    type={show ? 'text' : 'password'}
                    value={form.password}
                    onChange={set('password')}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    minLength={8}
                    required
                  />
                  <button type="button" className="link-btn" onClick={() => setShow(!show)} aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                    {show ? 'Ocultar' : 'Ver'}
                  </button>
                </span>
              </label>
              {mode === 'register' && <small className="mute">Mínimo 8 caracteres. Tus datos de este dispositivo se suben a la cuenta nueva.</small>}
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              <button className="btn primary big-btn" disabled={busy || server === 'none'}>
                {busy ? 'Un momento…' : mode === 'login' ? 'Entrar' : 'Crear cuenta'}
              </button>
            </form>
            <a className="skip-link" href="#hoy">
              Seguir sin cuenta (los datos se quedan solo en este dispositivo)
            </a>
          </>
        )}
      </section>
    </div>
  );
}
