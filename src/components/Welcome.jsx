import { useState } from 'react';
import Logo from './Logo.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { useAccount } from '../store/AccountContext.jsx';
import { GOALS } from '../lib/metabolism.js';
import { today } from '../lib/dates.js';
import { toNum } from '../lib/training.js';

const hasData = (s) => s.workouts.length + s.runs.length + s.body.length + Object.keys(s.food).length + Object.keys(s.habits).length > 0;

/* Bienvenida para quien abre Kynetia por primera vez: tres pasos cortos */
export default function Welcome({ route }) {
  const { state, updateSettings, setWeight, notify } = useStore();
  const { user, server } = useAccount();
  const s = state.settings;
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ nombre: s.nombre || '', objetivo: s.objetivo || 'volumen', peso: '', altura: s.altura || '', edad: s.edad || '', sexo: s.sexo || 'h' });

  if (s.onboarded || user || server === 'checking' || route === 'acceso' || hasData(state)) return null;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function finish(goTo) {
    const altura = toNum(form.altura);
    const edad = toNum(form.edad);
    const peso = toNum(form.peso);
    updateSettings({
      onboarded: true,
      nombre: form.nombre.trim().slice(0, 40),
      objetivo: form.objetivo,
      sexo: form.sexo,
      ...(altura >= 120 && altura <= 230 ? { altura } : {}),
      ...(edad >= 14 && edad <= 99 ? { edad: Math.round(edad) } : {})
    });
    if (peso >= 30 && peso <= 250) setWeight(today(), Math.round(peso * 10) / 10);
    notify(form.nombre.trim() ? `¡Vamos, ${form.nombre.trim()}!` : '¡Vamos allá!');
    window.location.hash = goTo;
  }

  return (
    <div className="palette-backdrop welcome-backdrop">
      <div className="dialog welcome" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
        <div className="welcome-dots" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <i key={i} className={i <= step ? 'on' : ''} />
          ))}
        </div>

        {step === 0 && (
          <>
            <Logo size={48} />
            <h2 id="welcome-title">Bienvenido a Kynetia</h2>
            <p className="mute">Tu entrenamiento, tu comida y tu progreso en un solo sitio. Dos preguntas rápidas y empezamos.</p>
            <label className="form">
              ¿Cómo te llamas?
              <input value={form.nombre} onChange={set('nombre')} autoComplete="given-name" maxLength={40} autoFocus />
            </label>
            <p className="welcome-label">¿Qué buscas ahora?</p>
            <div className="segmented">
              {Object.entries(GOALS).map(([id, g]) => (
                <button key={id} type="button" className={form.objetivo === id ? 'on' : ''} onClick={() => setForm({ ...form, objetivo: id })}>
                  <b>{g.label}</b>
                  <small>{g.hint}</small>
                </button>
              ))}
            </div>
            <div className="welcome-actions">
              <button type="button" className="btn ghost" onClick={() => finish('hoy')}>
                Saltar
              </button>
              <button type="button" className="btn primary" onClick={() => setStep(1)}>
                Siguiente
              </button>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <h2 id="welcome-title">Tu cuerpo</h2>
            <p className="mute">Con esto calculo tus calorías, tu proteína y tu gasto diario. Puedes cambiarlo cuando quieras.</p>
            <div className="form form-grid">
              <label>
                Peso (kg)
                <input inputMode="decimal" value={form.peso} onChange={set('peso')} autoFocus />
              </label>
              <label>
                Altura (cm)
                <input inputMode="numeric" value={form.altura} onChange={set('altura')} />
              </label>
              <label>
                Edad
                <input inputMode="numeric" value={form.edad} onChange={set('edad')} />
              </label>
              <label>
                Sexo
                <select value={form.sexo} onChange={set('sexo')}>
                  <option value="h">Hombre</option>
                  <option value="m">Mujer</option>
                </select>
              </label>
            </div>
            <div className="welcome-actions">
              <button type="button" className="btn ghost" onClick={() => setStep(0)}>
                Atrás
              </button>
              <button type="button" className="btn primary" onClick={() => setStep(2)}>
                Siguiente
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2 id="welcome-title">¿Guardamos tus datos en la nube?</h2>
            <p className="mute">
              Con una cuenta gratuita tendrás lo mismo en el móvil y en el ordenador, y no perderás nada si cambias de móvil. Sin cuenta, todo se guarda solo en este dispositivo.
            </p>
            <div className="choice-grid">
              {server === 'ok' && (
                <button type="button" className="choice" onClick={() => finish('acceso')}>
                  <b>Crear cuenta</b>
                  <small>Recomendado · un minuto</small>
                </button>
              )}
              <button type="button" className="choice" onClick={() => finish('hoy')}>
                <b>{server === 'ok' ? 'Seguir sin cuenta' : 'Empezar'}</b>
                <small>Puedes crearla luego en Perfil</small>
              </button>
            </div>
            <div className="welcome-actions">
              <button type="button" className="btn ghost" onClick={() => setStep(1)}>
                Atrás
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
