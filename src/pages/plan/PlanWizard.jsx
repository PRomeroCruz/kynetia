import { otherName } from '../../data/sports.js';
import { useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { DEFAULT_CONFIG, PRIORITIES, SPLITS, generatePlan } from '../../lib/generator.js';
import { DAY_NAMES } from '../../lib/dates.js';
import SportDays from '../../components/SportDays.jsx';

export const SPORT_CHOICES = [
  ['gym', 'Gimnasio', 'Rutinas de fuerza con series, pesos y técnica'],
  ['run', 'Correr', 'Rodajes, series y una tirada larga'],
  ['bike', 'Ciclismo', 'Rodaje, intervalos y una salida larga'],
  ['swim', 'Natación', 'Técnica, series y nado continuo'],
  ['hyrox', 'HYROX', 'Estaciones y rondas de carrera + estación'],
  ['other', 'Otro deporte', 'Pádel, fútbol, tenis, escalada, yoga…']
];

const runLabel = (t, cfg) => (t === 'sat' ? (cfg.hyrox ? 'Larga / rondas' : 'Tirada larga') : t === 'b' ? 'Carrera · series' : 'Carrera suave');
const bikeLabel = { a: 'Bici suave', b: 'Bici series', c: 'Bici suave', d: 'Bici suave', e: 'Bici suave', long: 'Bici larga' };

/* Preguntas para crear el plan a tu medida */
export default function PlanWizard({ onClose }) {
  const { state, setState, notify } = useStore();
  const [step, setStep] = useState(0);
  const [cfg, setCfg] = useState({ ...DEFAULT_CONFIG, ...(state.plan?.config || {}) });
  const preview = generatePlan(cfg);
  const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  function save() {
    const deportes = SPORT_CHOICES.map(([id]) => id).filter((id) => (id === 'gym' ? cfg.gym !== false : cfg[id]));
    setState((s) => ({ ...s, plan: preview, daySwaps: {}, settings: { ...s.settings, deportes } }));
    notify('Plan nuevo guardado');
    onClose();
  }

  const gym = cfg.gym !== false;
  const sportsStep = (
    <>
      <h2 id="wiz-title">¿Qué entrenas?</h2>
      <p className="mute">Elige todo lo que hagas. El plan reparte las sesiones en la semana.</p>
      <div className="segmented split-pick">
        {SPORT_CHOICES.map(([id, l, hint]) => {
          const on = id === 'gym' ? gym : !!cfg[id];
          return (
            <button key={id} type="button" aria-pressed={on} className={on ? 'on' : ''} onClick={() => setCfg({ ...cfg, [id]: id === 'gym' ? !gym : !cfg[id] })}>
              <b>
                {on ? '✓ ' : ''}
                {l}
              </b>
              <small>{hint}</small>
            </button>
          );
        })}
      </div>
    </>
  );
  const chosen = SPORT_CHOICES.map(([id]) => id).filter((id) => (id === 'gym' ? gym : cfg[id]));
  const daysStep = (
    <>
      <h2 id="wiz-title">¿Cuántos días de cada uno?</h2>
      <p className="mute">Elige los días a la semana de cada deporte. El plan los reparte para que no se pisen.</p>
      <SportDays sports={chosen} cfg={cfg} onChange={setCfg} />
    </>
  );
  const gymSteps = [
    <>
      <h2 id="wiz-title">¿Qué tipo de rutina prefieres?</h2>
      <div className="segmented split-pick">
        {Object.entries(SPLITS).map(([id, s]) => (
          <button key={id} type="button" className={cfg.split === id ? 'on' : ''} onClick={() => setCfg({ ...cfg, split: id })}>
            <b>{s.label}</b>
            <small>{s.hint}</small>
          </button>
        ))}
      </div>
    </>,
    <>
      <h2 id="wiz-title">¿Qué músculos quieres priorizar?</h2>
      <p className="mute">Llevan una serie más. Puedes elegir varios o ninguno.</p>
      <div className="chip-pick">
        {Object.entries(PRIORITIES).map(([id, l]) => (
          <button key={id} type="button" aria-pressed={cfg.prio.includes(id)} className={cfg.prio.includes(id) ? 'on' : ''} onClick={() => setCfg({ ...cfg, prio: toggle(cfg.prio, id) })}>
            {l}
          </button>
        ))}
      </div>
    </>
  ];
  const weekStep = (
    <>
      <h2 id="wiz-title">Tu semana</h2>
      <p className="mute">Así queda. Puedes cambiar días sueltos más tarde desde Entreno.</p>
      <div className="wiz-week">
        {preview.template.map((t, i) => (
          <div key={DAY_NAMES[i]} className={t.gym || t.run || t.swim || t.bike || t.other ? '' : 'day-off'}>
            <b>{DAY_NAMES[i]}</b>
            {t.gym && <span className="wiz-gym">{preview.routines[t.gym].n}</span>}
            {t.run && <span className="wiz-run">{runLabel(t.run, cfg)}</span>}
            {t.bike && <span className="wiz-bike">{bikeLabel[t.bike]}</span>}
            {t.swim && <span className="wiz-swim">Natación</span>}
            {t.other && <span className="wiz-other">{otherName(t.other)}</span>}
            {!t.gym && !t.run && !t.swim && !t.bike && !t.other && <span className="mute">Descanso</span>}
          </div>
        ))}
      </div>
    </>
  );
  const steps = [sportsStep, daysStep, ...(gym ? gymSteps : []), weekStep];
  const nothing = !gym && !cfg.run && !cfg.bike && !cfg.swim && !cfg.hyrox;

  return (
    <div className="palette-backdrop welcome-backdrop">
      <div className="dialog welcome wizard" role="dialog" aria-modal="true" aria-labelledby="wiz-title">
        <div className="welcome-dots" aria-hidden="true">
          {steps.map((_, i) => (
            <i key={i} className={i <= step ? 'on' : ''} />
          ))}
        </div>
        {steps[Math.min(step, steps.length - 1)]}
        <div className="welcome-actions">
          <button type="button" className="btn ghost" onClick={() => (step ? setStep(step - 1) : onClose())}>
            {step ? 'Atrás' : 'Cancelar'}
          </button>
          {step < steps.length - 1 ? (
            <button type="button" className="btn primary" disabled={nothing} onClick={() => setStep(Math.min(step + 1, steps.length - 1))}>
              Siguiente
            </button>
          ) : (
            <button type="button" className="btn primary" onClick={save}>
              Guardar mi plan
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
