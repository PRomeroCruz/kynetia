import { useState } from 'react';
import Logo from './Logo.jsx';
import EventPicker from './EventPicker.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { useAccount } from '../store/AccountContext.jsx';
import { GOALS } from '../lib/metabolism.js';
import { addDays, today } from '../lib/dates.js';
import { parseTime, toNum } from '../lib/training.js';
import { DAY_KEY, DEFAULT_CONFIG, generatePlan } from '../lib/generator.js';
import SportDays from './SportDays.jsx';
import { goalName } from '../lib/progress.js';
import { uid } from '../lib/id.js';

/* Pruebas con tiempo objetivo: qué objetivo se crea y un ejemplo */
const TIME_GOAL = {
  hyrox: { goal: { type: 'hyrox' }, hint: '1:30:00' },
  '10k': { goal: { type: 'tiempo', km: 10 }, hint: '50:00' },
  media: { goal: { type: 'tiempo', km: 21.1 }, hint: '1:50:00' }
};
import Select from './Select.jsx';
import { SPORT_CHOICES } from '../pages/plan/PlanWizard.jsx';

const hasData = (s) => s.workouts.length + s.runs.length + s.body.length + Object.keys(s.food).length + Object.keys(s.habits).length > 0;

/* Bienvenida para quien abre Kynetia por primera vez: tres pasos cortos */
export default function Welcome({ route }) {
  const { state, setState, updateSettings, setWeight, notify } = useStore();
  const { user } = useAccount();
  const s = state.settings;
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ nombre: s.nombre || user?.name || '', objetivo: s.objetivo || '', peso: '', altura: s.altura || '', edad: s.edad || '', sexo: s.sexo || '', evento: { tipo: '', nombre: '', fecha: '' }, pesoMeta: '', tiempoMeta: '', deportes: [], dias: {} });
  // Nada viene marcado: cada respuesta la elige el usuario
  const daysMissing = form.deportes.some((k) => !form.dias[DAY_KEY[k]]) || (form.deportes.includes('other') && !form.dias.otherSport);

  if (s.onboarded || !user || route === 'acceso' || hasData(state)) return null;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function finish(goTo) {
    const altura = toNum(form.altura);
    const edad = toNum(form.edad);
    const peso = toNum(form.peso);
    updateSettings({
      onboarded: true,
      nombre: form.nombre.trim().slice(0, 40),
      objetivo: form.objetivo || 'mantener',
      ...(form.sexo ? { sexo: form.sexo } : {}),
      evento:
        form.evento.tipo === 'ninguna' || !form.evento.tipo
          ? { tipo: 'ninguna', inicio: today() }
          : form.evento.fecha
            ? { ...form.evento, nombre: form.evento.nombre.trim() || 'Mi prueba', inicio: today() }
            : { tipo: 'ninguna', inicio: today() },
      ...(altura >= 120 && altura <= 230 ? { altura } : {}),
      ...(edad >= 14 && edad <= 99 ? { edad: Math.round(edad) } : {})
    });
    if (peso >= 30 && peso <= 250) setWeight(today(), Math.round(peso * 10) / 10);
    // Metas que ha escrito: peso objetivo y tiempo de su prueba (salen en Hoy y en Progreso)
    const metas = [];
    const pm = toNum(form.pesoMeta);
    if (pm >= 30 && pm <= 250 && Math.abs(pm - peso) >= 0.5) metas.push({ type: 'peso', target: Math.round(pm * 10) / 10, start: peso >= 30 ? peso : null });
    const tg = TIME_GOAL[form.evento.tipo];
    const sec = tg && parseTime(form.tiempoMeta);
    if (tg && sec > 0 && form.evento.fecha) metas.push({ ...tg.goal, target: sec, start: null });
    if (metas.length) {
      const due = form.evento.tipo !== 'ninguna' && form.evento.fecha ? form.evento.fecha : addDays(today(), 140);
      setState((st) => ({ ...st, goals: [...(st.goals || []), ...metas.map((g) => ({ id: uid(), ...g, created: today(), due, main: true, n: goalName(g) }))] }));
    }
    // Plan a su medida según lo que entrena
    const dep = form.deportes.length ? form.deportes : ['gym'];
    const plan = generatePlan({
      ...DEFAULT_CONFIG,
      gym: dep.includes('gym'),
      ...form.dias,
      split: form.dias.days <= 3 ? 'full' : 'tl',
      run: dep.includes('run'),
      bike: dep.includes('bike'),
      swim: dep.includes('swim'),
      hyrox: dep.includes('hyrox'),
      other: dep.includes('other')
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
              <button type="button" className="btn primary" disabled={!form.objetivo} title={form.objetivo ? undefined : 'Elige qué buscas'} onClick={() => setStep(1)}>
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
            {form.deportes.length > 0 && (
              <>
                <p className="welcome-label">¿Cuántos días a la semana de cada uno?</p>
                <SportDays sports={form.deportes} cfg={form.dias} onChange={(dias) => setForm({ ...form, dias })} />
              </>
            )}
            <div className="welcome-actions">
              <button type="button" className="btn ghost" onClick={() => setStep(0)}>
                Atrás
              </button>
              <button type="button" className="btn primary" disabled={!form.deportes.length || daysMissing} title={daysMissing ? 'Elige los días de cada deporte' : undefined} onClick={() => setStep(2)}>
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
                <Select title="Sexo" value={form.sexo} onChange={set('sexo')}>
                  <option value="" disabled>
                    Elige
                  </option>
                  <option value="h">Hombre</option>
                  <option value="m">Mujer</option>
                </Select>
              </label>
              <label className="full">
                Peso objetivo (kg, opcional)
                <input inputMode="decimal" placeholder={form.objetivo === 'definir' ? 'Ej.: 74' : form.objetivo === 'volumen' ? 'Ej.: 82' : 'Déjalo vacío si no buscas cambiarlo'} value={form.pesoMeta} onChange={set('pesoMeta')} />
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
            {TIME_GOAL[form.evento.tipo] && (
              <label className="welcome-field">
                Tiempo objetivo (opcional)
                <input placeholder={TIME_GOAL[form.evento.tipo].hint} value={form.tiempoMeta} onChange={set('tiempoMeta')} />
                <small className="mute">Así o con horas: {TIME_GOAL[form.evento.tipo].hint}. Lo verás en Hoy con lo que te falta.</small>
              </label>
            )}
            <div className="welcome-actions">
              <button type="button" className="btn ghost" onClick={() => setStep(2)}>
                Atrás
              </button>
              <button type="button" className="btn primary" disabled={!form.evento.tipo || (form.evento.tipo !== 'ninguna' && !form.evento.fecha)} onClick={() => finish('hoy')}>
                Empezar
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
