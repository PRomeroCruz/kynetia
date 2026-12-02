import { useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { DEFAULT_CONFIG, PRIORITIES, SPLITS, generatePlan } from '../../lib/generator.js';
import { DAY_NAMES } from '../../lib/dates.js';

const SPORTS = [
  ['run', 'Correr', 'Dos carreras entre semana y una larga o rondas el sábado'],
  ['hyrox', 'Hyrox', 'Rutina de estaciones y rondas de carrera + estación'],
  ['swim', 'Natación', 'Una sesión suave a la semana para recuperar']
];

const runLabel = { a: 'Carrera', b: 'Carrera', sat: 'Larga / rondas' };

/* Preguntas para crear el plan a tu medida */
export default function PlanWizard({ onClose }) {
  const { state, setState, notify } = useStore();
  const [step, setStep] = useState(0);
  const [cfg, setCfg] = useState({ ...DEFAULT_CONFIG, ...(state.plan?.config || {}) });
  const preview = generatePlan(cfg);
  const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  function save() {
    setState((s) => ({ ...s, plan: preview, daySwaps: {} }));
    notify('Plan nuevo guardado');
    onClose();
  }

  const steps = [
    <>
      <h2 id="wiz-title">¿Cuántos días quieres ir al gimnasio?</h2>
      <p className="mute">El domingo siempre es de descanso. Con correr además, 5-6 días es mucho: si te cuesta recuperar, baja uno.</p>
      <div className="seg-row">
        {[3, 4, 5, 6].map((n) => (
          <button key={n} type="button" className={cfg.days === n ? 'on' : ''} onClick={() => setCfg({ ...cfg, days: n })}>
            <b>{n}</b>
            <small>días</small>
          </button>
        ))}
      </div>
    </>,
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
    </>,
    <>
      <h2 id="wiz-title">¿Qué más quieres hacer?</h2>
      <div className="segmented split-pick">
        {SPORTS.map(([id, l, hint]) => (
          <button key={id} type="button" aria-pressed={cfg[id]} className={cfg[id] ? 'on' : ''} onClick={() => setCfg({ ...cfg, [id]: !cfg[id] })}>
            <b>
              {cfg[id] ? '✓ ' : ''}
              {l}
            </b>
            <small>{hint}</small>
          </button>
        ))}
      </div>
    </>,
    <>
      <h2 id="wiz-title">Tu semana</h2>
      <p className="mute">Así queda. Puedes cambiar días sueltos más tarde desde Entreno.</p>
      <div className="wiz-week">
        {preview.template.map((t, i) => (
          <div key={DAY_NAMES[i]} className={t.gym || t.run || t.swim ? '' : 'day-off'}>
            <b>{DAY_NAMES[i]}</b>
            {t.gym && <span className="wiz-gym">{preview.routines[t.gym].n}</span>}
            {t.run && <span className="wiz-run">{runLabel[t.run]}</span>}
            {t.swim && <span className="wiz-swim">Natación</span>}
            {!t.gym && !t.run && !t.swim && <span className="mute">Descanso</span>}
          </div>
        ))}
      </div>
    </>
  ];

  return (
    <div className="palette-backdrop welcome-backdrop">
      <div className="dialog welcome wizard" role="dialog" aria-modal="true" aria-labelledby="wiz-title">
        <div className="welcome-dots" aria-hidden="true">
          {steps.map((_, i) => (
            <i key={i} className={i <= step ? 'on' : ''} />
          ))}
        </div>
        {steps[step]}
        <div className="welcome-actions">
          <button type="button" className="btn ghost" onClick={() => (step ? setStep(step - 1) : onClose())}>
            {step ? 'Atrás' : 'Cancelar'}
          </button>
          {step < steps.length - 1 ? (
            <button type="button" className="btn primary" onClick={() => setStep(step + 1)}>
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
