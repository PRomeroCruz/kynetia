import { useState } from 'react';
import Logo from './Logo.jsx';
import EventPicker from './EventPicker.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { useAccount } from '../store/AccountContext.jsx';
import { GOALS } from '../lib/metabolism.js';
import { today } from '../lib/dates.js';
import { toNum } from '../lib/training.js';
import { DEFAULT_CONFIG, generatePlan } from '../lib/generator.js';
import { SPORT_CHOICES } from '../pages/plan/PlanWizard.jsx';

const hasData = (s) => s.workouts.length + s.runs.length + s.body.length + Object.keys(s.food).length + Object.keys(s.habits).length > 0;

/* Bienvenida para quien abre Kynetia por primera vez: tres pasos cortos */
export default function Welcome({ route }) {
  const { state, setState, updateSettings, setWeight, notify } = useStore();
  const { user } = useAccount();
  const s = state.settings;
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ nombre: s.nombre || user?.name || '', objetivo: s.objetivo || 'volumen', peso: '', altura: s.altura || '', edad: s.edad || '', sexo: s.sexo || 'h', evento: { tipo: 'ninguna', nombre: '', fecha: '' }, deportes: ['gym'], dias: 4 });

  if (s.onboarded || !user || route === 'acceso' || hasData(state)) return null;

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
      evento:
        form.evento.tipo === 'ninguna'
          ? { tipo: 'ninguna', inicio: today() }
          : form.evento.fecha
            ? { ...form.evento, nombre: form.evento.nombre.trim() || 'Mi prueba' }
            : { tipo: 'ninguna', inicio: today() },
      ...(altura >= 120 && altura <= 230 ? { altura } : {}),
      ...(edad >= 14 && edad <= 99 ? { edad: Math.round(edad) } : {})
    });
    if (peso >= 30 && peso <= 250) setWeight(today(), Math.round(peso * 10) / 10);
    // Plan a su medida según lo que entrena
    const dep = form.deportes.length ? form.deportes : ['gym'];
    const plan = generatePlan({
      ...DEFAULT_CONFIG,
      gym: dep.includes('gym'),
      days: form.dias,
      split: form.dias <= 3 ? 'full' : 'tl',
      run: dep.includes('run'),
      bike: dep.includes('bike'),
      swim: dep.includes('swim'),
      hyrox: dep.includes('hyrox')
    });
    setState((st) => ({ ...st, plan, daySwaps: {}, settings: { ...st.settings, deportes: dep } }));
    notify(form.nombre.trim() ? `¡Vamos, ${form.nombre.trim()}!` : '¡Vamos allá!');
    window.location.hash = goTo;
  }

  return (
    <div className="palette-backdrop welcome-backdrop">
      <div className="dialog welcome" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
        <div className="welcome-dots" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <i key={i} className={i <= step ? 'on' : ''} />
          ))}
        </div>

        {step === 0 && (
          <>
            <Logo size={48} />
            <h2 id="welcome-title">Bienvenido a Kynetia</h2>
            <p className="mute">Tu entrenamiento, tu comida y tu progreso en un solo sitio. Cuatro preguntas rápidas y empezamos.</p>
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
            <h2 id="welcome-title">¿Qué entrenas?</h2>
            <p className="mute">Marca todo lo que hagas. Con esto te preparo el plan de la semana y la app solo te enseña lo tuyo.</p>
            <div className="chip-pick sport-pick">
              {SPORT_CHOICES.map(([id, l]) => {
                const on = form.deportes.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={on}
                    className={on ? 'on' : ''}
                    onClick={() => setForm({ ...form, deportes: on ? form.deportes.filter((x) => x !== id) : [...form.deportes, id] })}
                  >
                    {on ? '✓ ' : ''}
                    {l}
                  </button>
                );
              })}
            </div>
            {form.deportes.includes('gym') && (
              <>
                <p className="welcome-label">¿Cuántos días de gimnasio a la semana?</p>
                <div className="seg-row">
                  {[3, 4, 5, 6].map((n) => (
                    <button key={n} type="button" className={form.dias === n ? 'on' : ''} onClick={() => setForm({ ...form, dias: n })}>
                      <b>{n}</b>
                      <small>días</small>
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="welcome-actions">
              <button type="button" className="btn ghost" onClick={() => setStep(0)}>
                Atrás
              </button>
              <button type="button" className="btn primary" disabled={!form.deportes.length} onClick={() => setStep(2)}>
                Siguiente
              </button>
            </div>
          </>
        )}

        {step === 2 && (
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
              <button type="button" className="btn ghost" onClick={() => setStep(1)}>
                Atrás
              </button>
              <button type="button" className="btn primary" onClick={() => setStep(3)}>
                Siguiente
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h2 id="welcome-title">¿Preparas alguna prueba?</h2>
            <p className="mute">Si tienes una fecha (una carrera, una marcha, un HYROX…), tu plan de 20 semanas acaba ese día. Si no, entrenas en ciclos de 20 semanas.</p>
            <EventPicker value={form.evento} onChange={(evento) => setForm({ ...form, evento })} />
            <div className="welcome-actions">
              <button type="button" className="btn ghost" onClick={() => setStep(2)}>
                Atrás
              </button>
              <button type="button" className="btn primary" disabled={form.evento.tipo !== 'ninguna' && !form.evento.fecha} onClick={() => finish('hoy')}>
                Empezar
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
