import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import Emblem from '../components/Emblem.jsx';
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
  const { user, server, login, loginDemo, register, resetPassword, logout } = useAccount();
  const [demo, setDemo] = useState(false);
  useEffect(() => {
    api('/health').then((r) => setDemo(!!r.demo && !!r.db)).catch(() => {});
  }, []);

  async function enterDemo() {
    setError('');
    setBusy(true);
    try {
      await loginDemo();
      notify('Estás en la cuenta de demostración: 10 semanas de datos de ejemplo');
      window.location.hash = 'hoy';
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  const { notify } = useStore();
  // Enlace del correo: #restablecer=TOKEN
  const resetToken = window.location.hash.startsWith('#restablecer=') ? window.location.hash.slice('#restablecer='.length) : null;
  const [mode, setMode] = useState(resetToken ? 'reset' : 'login'); // login | register | forgot | reset
  const [form, setForm] = useState({ name: '', email: '', password: '', privacy: false });
  const [sent, setSent] = useState(null); // resultado de «he olvidado la contraseña»
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (mode === 'register' && !form.privacy) return setError('Para crear la cuenta tienes que aceptar la política de privacidad.');
    setBusy(true);
    try {
      if (mode === 'forgot') {
        const r = await api('/auth/forgot', { method: 'POST', body: { email: form.email } });
        setSent(r.mail ? 'mail' : 'nomail');
        return;
      }
      const u =
        mode === 'reset'
          ? await resetPassword(resetToken, form.password)
          : mode === 'login'
            ? await login(form.email, form.password)
            : await register(form.name, form.email, form.password);
      notify(mode === 'reset' ? 'Contraseña cambiada. ¡Ya estás dentro!' : mode === 'login' ? `Hola de nuevo, ${u.name}` : `Cuenta creada. ¡Bienvenido, ${u.name}!`);
      const h = window.location.hash.slice(1);
      if (['', 'acceso', 'inicio'].includes(h) || h.startsWith('restablecer=')) window.location.hash = 'hoy';
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <aside className="auth-side">
        <a className="brand" href="#hoy">
          <Logo size={52} />
          <span className="wordmark">Kynetia</span>
        </a>
        <h1 className="auth-title">Entrena. Registra. Evoluciona.</h1>
        <Emblem kind="casco" size={150} className="auth-emblem" />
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
              <button type="button" className="btn" onClick={() => logout().catch((e) => notify(e.message))}>
                Cerrar sesión
              </button>
            </div>
          </>
        ) : (
          <>
            {(mode === 'login' || mode === 'register') && (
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
            )}
            {mode === 'forgot' && (
              <>
                <h2>¿Has olvidado la contraseña?</h2>
                <p className="mute small">Escribe tu correo y te mandamos un enlace para poner una nueva.</p>
              </>
            )}
            {mode === 'reset' && (
              <>
                <h2>Pon tu contraseña nueva</h2>
                <p className="mute small">Mínimo 8 caracteres. Al guardarla entrarás directamente.</p>
              </>
            )}

            {server === 'none' && <p className="note">No se puede conectar con el servidor de Kynetia. Inténtalo de nuevo en un momento.</p>}
            {server === 'offline' && <p className="note">No tienes conexión. Conéctate a internet para entrar en tu cuenta.</p>}

            {mode === 'forgot' && sent ? (
              <div className="auth-form">
                <p className={sent === 'mail' ? 'advice tone-ok' : 'note'}>
                  {sent === 'mail'
                    ? `Si ${form.email} tiene cuenta, te llegará un correo en un minuto. Mira también en spam.`
                    : 'Este servidor aún no puede enviar correos. Pide al administrador que te ponga una contraseña temporal desde el panel de Admin.'}
                </p>
                <button type="button" className="btn" onClick={() => { setMode('login'); setSent(null); }}>
                  Volver a entrar
                </button>
              </div>
            ) : (
              <form className="form auth-form" onSubmit={submit}>
                {mode === 'register' && (
                  <label>
                    Nombre
                    <input value={form.name} onChange={set('name')} autoComplete="given-name" maxLength={40} required />
                  </label>
                )}
                {mode !== 'reset' && (
                  <label>
                    Correo
                    <input type="email" value={form.email} onChange={set('email')} autoComplete="email" required />
                  </label>
                )}
                {mode !== 'forgot' && (
                  <label>
                    {mode === 'reset' ? 'Contraseña nueva' : 'Contraseña'}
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
                )}
                {mode === 'register' && (
                  <label className="check-row">
                    <input type="checkbox" checked={form.privacy} onChange={(e) => setForm({ ...form, privacy: e.target.checked })} />
                    <span>
                      He leído y acepto la <a href="#privacidad">política de privacidad</a>. Kynetia guarda datos de salud (peso, medidas, comida) solo para darte el servicio.
                    </span>
                  </label>
                )}
                {error && (
                  <p className="form-error" role="alert">
                    {error}
                  </p>
                )}
                <button className="btn primary big-btn" disabled={busy || server === 'offline'}>
                  {busy ? 'Un momento…' : { login: 'Entrar', register: 'Crear cuenta', forgot: 'Enviar enlace', reset: 'Guardar y entrar' }[mode]}
                </button>
                {mode === 'login' && (
                  <button type="button" className="link-btn forgot-link" onClick={() => { setMode('forgot'); setError(''); }}>
                    ¿Has olvidado la contraseña?
                  </button>
                )}
                {(mode === 'forgot' || mode === 'reset') && (
                  <button type="button" className="link-btn forgot-link" onClick={() => { setMode('login'); setError(''); window.location.hash = 'acceso'; }}>
                    Volver a entrar
                  </button>
                )}
              </form>
            )}
            {demo && mode === 'login' && !sent && (
              <div className="demo-box">
                <span className="demo-or">o</span>
                <button type="button" className="btn demo-btn" disabled={busy || server === 'offline'} onClick={enterDemo}>
                  Probar con datos de ejemplo
                </button>
                <small className="mute">Entra en una cuenta de demostración con 10 semanas de entrenos, comidas y progreso. Se reinicia cada vez que entras.</small>
              </div>
            )}
            <p className="skip-link">
              Para usar Kynetia necesitas una cuenta. Es gratis y tus datos quedan guardados en la nube. · <a href="#privacidad">Privacidad y aviso legal</a>
            </p>
          </>
        )}
      </section>
    </div>
  );
}
