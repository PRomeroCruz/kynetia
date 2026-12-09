import { useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { useWorkout } from '../../store/WorkoutContext.jsx';
import { useGuide } from '../../components/Guide.jsx';
import CenterPicker from '../../components/CenterPicker.jsx';
import AssistDock from '../../components/AssistDock.jsx';
import { SPORT_CFG, blockText, blocksTotals } from '../../components/IntervalBuilder.jsx';
import { EQUIP, FOR_SPORT, GOALS_T, INJURIES, LEVELS, generateTraining, toRoutine } from '../../lib/trainplan.js';
import { FOCUS as SWIM_FOCUS, focusWorkout, setText } from '../../lib/swim.js';
import { fmtRest, newDraft } from '../../lib/workout.js';
import { nf } from '../../lib/training.js';
import { uid } from '../../lib/id.js';

const DEFAULTS = { objetivo: 'hipertrofia', nivel: 'intermedio', dias: 3, minutos: 60, material: ['gym'], lesiones: [], deporte: 'gym', diasDeporte: 3 };
// Deportes con sesiones propias además del gimnasio
const OWN = { swim: 'natación', run: 'carrera', bike: 'bici', hyrox: 'carrera' };
const SWIM_BY_GOAL = { explosividad: ['velocidad', 'tecnica', 'fuerza'], agilidad: ['velocidad', 'tecnica'], resistencia: ['resistencia', 'tecnica', 'velocidad'], grasa: ['resistencia', 'velocidad', 'tecnica'], fuerza: ['fuerza', 'tecnica', 'resistencia'], hipertrofia: ['fuerza', 'tecnica', 'resistencia'], salud: ['tecnica', 'resistencia'] };
const RUN_BY_GOAL = { explosividad: ['velocidad', 'cuestas', 'resistencia'], agilidad: ['fartlek', 'velocidad', 'resistencia'], resistencia: ['resistencia', 'umbral', 'fartlek'], grasa: ['fartlek', 'resistencia', 'umbral'], fuerza: ['cuestas', 'resistencia', 'umbral'], hipertrofia: ['resistencia', 'fartlek'], salud: ['resistencia', 'fartlek'] };
const BIKE_BY_GOAL = { explosividad: ['sprints', 'vo2', 'z2'], agilidad: ['sprints', 'z2'], resistencia: ['z2', 'sweet', 'vo2'], grasa: ['z2', 'vo2', 'sweet'], fuerza: ['fuerza', 'z2', 'sweet'], hipertrofia: ['z2', 'fuerza'], salud: ['z2', 'sweet'] };
const SWIM_M = { principiante: 1500, intermedio: 2500, avanzado: 3500 };

/* Sesiones del deporte (piscina, carrera o bici) según el objetivo y el nivel */
function sportSessions(o) {
  const n = Math.max(1, Math.min(6, Number(o.diasDeporte) || 3));
  if (o.deporte === 'swim') {
    const keys = SWIM_BY_GOAL[o.objetivo] || SWIM_BY_GOAL.salud;
    const m = Math.min(SWIM_M[o.nivel] || 2500, (Number(o.minutos) || 60) * 55);
    return Array.from({ length: n }, (_, i) => {
      const w = focusWorkout(keys[i % keys.length], m);
      return { sport: 'swim', name: `Piscina ${i + 1} · ${w.title}`, focus: SWIM_FOCUS[w.focus]?.d, lines: w.sets.map(setText), total: `${nf(w.total)} m`, sets: w.sets };
    });
  }
  const sport = o.deporte === 'bike' ? 'bike' : 'run';
  const cfg = SPORT_CFG[sport];
  const keys = (sport === 'bike' ? BIKE_BY_GOAL : RUN_BY_GOAL)[o.objetivo] || ['resistencia'];
  return Array.from({ length: n }, (_, i) => {
    const f = cfg.focus[keys[i % keys.length]];
    const blocks = f.blocks();
    const t = blocksTotals(blocks);
    return { sport, name: `${sport === 'bike' ? 'Bici' : 'Carrera'} ${i + 1} · ${f.n}`, focus: f.d, lines: blocks.map(blockText), total: `${t.km ? `${nf(t.km)} km · ` : ''}${t.min} min`, sets: blocks };
  });
}

/**
 * Asistente de entrenamiento: a la izquierda lo que quieres (objetivo, nivel, deporte,
 * días, minutos, material y lesiones); a la derecha tu semana entera: rutinas de
 * gimnasio (adaptadas a tu deporte) y, si nadas, corres o vas en bici, también esas sesiones.
 */
export default function TrainAssistant({ onStarted }) {
  const { state, setState, updateSettings, notify } = useStore();
  const { setDraft } = useWorkout();
  const { open } = useGuide();
  const [o, setO] = useState(() => ({ ...DEFAULTS, ...(state.settings.trainPrefs || {}) }));
  const [plan, setPlan] = useState(null);
  const [saved, setSaved] = useState(null);
  const [view, setView] = useState(false);
  const set = (k, v) => setO((x) => ({ ...x, [k]: v }));
  const toggle = (k, v) => set(k, o[k].includes(v) ? o[k].filter((x) => x !== v) : [...o[k], v]);
  const own = OWN[o.deporte];

  function make() {
    updateSettings({ trainPrefs: o });
    const gym = generateTraining(o);
    const adapted = o.deporte !== 'gym' ? ` (adaptado a ${FOR_SPORT[o.deporte].n.toLowerCase()})` : '';
    setPlan({ ...gym, days: gym.days.map((d) => ({ ...d, name: `${d.name}${adapted}` })), sport: own ? sportSessions(o) : [] });
    setSaved(null);
    setView(true);
  }

  function save() {
    const routines = plan.days.map((d) => ({ id: uid(), ...toRoutine(plan.title, d) }));
    const tplKey = { swim: 'swimTemplates', run: 'runTemplates', bike: 'bikeTemplates' };
    setState((s) => {
      const settings = { ...s.settings };
      plan.sport.forEach((x) => {
        const k = tplKey[x.sport];
        const list = (settings[k] || []).filter((t) => t.name !== x.name);
        settings[k] = [...list, { id: uid(), name: x.name, ...(x.sport === 'swim' ? { sets: x.sets.map(({ id, ...r }) => r) } : { blocks: x.sets.map(({ id, ...r }) => r) }) }].slice(-12);
      });
      return { ...s, settings, customRoutines: [...(s.customRoutines || []), ...routines] };
    });
    setSaved(routines.map((r) => r.id));
    notify(`Tu entrenamiento ya está puesto: ${routines.length} rutinas en Gimnasio${plan.sport.length ? ` y ${plan.sport.length} sesiones de ${own} en sus plantillas` : ''}`);
    return routines;
  }

  function start() {
    const ids = saved || save().map((r) => r.id);
    const list = [...(state.customRoutines || []), ...plan.days.map((d, i) => ({ id: ids[i], ...toRoutine(plan.title, d) }))];
    setDraft(newDraft(ids[0], state.workouts, list, {}, state.settings?.restPrefs));
    setView(false);
    onStarted?.();
  }

  const segs = (k, values, labelFn = (v) => v) => (
    <div className="seg-row compact" role="radiogroup">
      {values.map((n) => (
        <button key={n} type="button" role="radio" aria-checked={o[k] === n} className={o[k] === n ? 'on' : ''} onClick={() => set(k, n)}>
          {labelFn(n)}
        </button>
      ))}
    </div>
  );

  const panel = (
    <>
        <p className="eyebrow">Asistente de entrenamiento</p>
        <h2 className="no-margin">Tu rutina a medida</h2>
        <p className="mute small">Cuéntame qué quieres y te monto la semana. Funciona con reglas de entrenamiento y la biblioteca de ejercicios (no usa ninguna IA externa).</p>

        <div className="assist-fields">
          <div className="diet-field">
            <span>Qué quieres mejorar</span>
            <CenterPicker inline value={o.objetivo} options={Object.entries(GOALS_T).map(([k, g]) => [k, g.n, g.d])} onChange={(v) => set('objetivo', v)} label="Objetivo" title="¿Qué quieres mejorar?" />
          </div>
          <div className="diet-field">
            <span>Para qué deporte</span>
            <CenterPicker inline value={o.deporte} options={Object.entries(FOR_SPORT).map(([k, s]) => [k, s.n, s.d])} onChange={(v) => set('deporte', v)} title="¿Para qué deporte entrenas?" />
          </div>
          <div className="diet-field">
            <span>Nivel</span>
            {segs('nivel', Object.keys(LEVELS), (k) => LEVELS[k])}
          </div>
          <div className="diet-field">
            <span>Días de gimnasio a la semana</span>
            {segs('dias', [2, 3, 4, 5, 6])}
          </div>
          {own && (
            <div className="diet-field">
              <span>Días de {own} a la semana</span>
              {segs('diasDeporte', [1, 2, 3, 4, 5, 6])}
            </div>
          )}
          <div className="diet-field">
            <span>Minutos por sesión</span>
            {segs('minutos', [30, 45, 60, 75, 90])}
          </div>
          <div className="diet-field">
            <span>Material</span>
            <div className="chip-pick">
              {Object.entries(EQUIP).map(([k, n]) => (
                <button key={k} type="button" aria-pressed={o.material.includes(k)} className={o.material.includes(k) ? 'on' : ''} onClick={() => toggle('material', k)}>
                  {n}
                </button>
              ))}
            </div>
            <input value={o.otroMaterial || ''} maxLength={120} placeholder="¿Otro material? Por ejemplo: barra de dominadas, cajón…" aria-label="Otro material" onChange={(e) => set('otroMaterial', e.target.value)} />
          </div>
          <div className="diet-field">
            <span>¿Alguna lesión o molestia?</span>
            <div className="chip-pick">
              {Object.entries(INJURIES).map(([k, n]) => (
                <button key={k} type="button" aria-pressed={o.lesiones.includes(k)} className={o.lesiones.includes(k) ? 'on' : ''} onClick={() => toggle('lesiones', k)}>
                  {n}
                </button>
              ))}
            </div>
            <input value={o.otraLesion || ''} maxLength={120} placeholder="¿Otra? Por ejemplo: tendinitis en el codo" aria-label="Otra lesión o molestia" onChange={(e) => set('otraLesion', e.target.value)} />
          </div>
          <label className="assist-ask">
            <span className="row between assist-ask-head">
              ¿Algo más que quieras?
              {state.settings.trainPrefs?.peticion && o.peticion === state.settings.trainPrefs.peticion && (
                <button type="button" className="link-btn" onClick={() => set('peticion', '')}>
                  Es lo de la última vez · Borrar
                </button>
              )}
            </span>
            <textarea rows={3} maxLength={300} value={o.peticion || ''} placeholder="Por ejemplo: más pierna y abdomen, sin saltos, que el viernes sea más corto…" onChange={(e) => set('peticion', e.target.value)} />
            <small className="mute">Lo tenemos en cuenta al montar la rutina y te decimos qué hemos cambiado.</small>
          </label>
        </div>
        <button type="button" className="btn primary diet-go" onClick={make}>
          {plan ? 'Volver a generar' : 'Crear mi rutina'}
        </button>
        {plan && !view && (
          <button type="button" className="btn ghost diet-go" onClick={() => setView(true)}>
            Ver la última rutina
          </button>
        )}
    </>
  );

  const result = plan && (
          <>
            <div className="row between diet-result-head">
              <div>
                <p className="eyebrow no-margin">Tu semana</p>
                <h2 className="no-margin">
                  {plan.title}
                  {own ? ` + ${plan.sport.length} de ${own}` : ''}
                </h2>
              </div>
              <div className="row nowrap">
                <button
                  type="button"
                  className="btn"
                  disabled={!!saved}
                  onClick={() => {
                    save();
                    setView(false);
                  }}
                >
                  {saved ? 'Guardado' : 'Guardar todo'}
                </button>
                <button type="button" className="btn primary" onClick={start}>
                  Empezar el día 1
                </button>
              </div>
            </div>
            <ul className="guide-tips train-tips">
              {plan.tips.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>

            {plan.sport.length > 0 && (
              <>
                <h3 className="section-label">Sesiones de {own}</h3>
                <ol className="diet-meals">
                  {plan.sport.map((x) => (
                    <li key={x.name}>
                      <div className="diet-meal-head">
                        <div className="grow">
                          <b>{x.name}</b>
                          <small className="mute block">
                            {x.total} · {x.focus}
                          </small>
                        </div>
                      </div>
                      <ol className="assist-lines">
                        {x.lines.map((l, i) => (
                          <li key={i}>{l}</li>
                        ))}
                      </ol>
                    </li>
                  ))}
                </ol>
                <h3 className="section-label">Gimnasio{o.deporte !== 'gym' ? ` adaptado a ${FOR_SPORT[o.deporte].n.toLowerCase()}` : ''}</h3>
              </>
            )}
            <ol className="diet-meals">
              {plan.days.map((d) => (
                <li key={d.name}>
                  <div className="diet-meal-head">
                    <div className="grow">
                      <b>{d.name}</b>
                      <small className="mute block">
                        {d.items.length} ejercicios · unos {d.min} minutos con el calentamiento
                      </small>
                    </div>
                  </div>
                  <table className="train-table">
                    <thead>
                      <tr>
                        <th>Ejercicio</th>
                        <th>Series</th>
                        <th>Reps</th>
                        <th>Descanso</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.items.map((x) => (
                        <tr key={x.n}>
                          <td>
                            <button type="button" className="link-text" onClick={() => open(x.n)}>
                              {x.n}
                            </button>
                            {x.note && <small className="mute block">{x.note}</small>}
                          </td>
                          <td>{x.sets}</td>
                          <td>{x.reps}</td>
                          <td>{fmtRest(x.rest)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </li>
              ))}
            </ol>
          </>
  );

  return (
    <AssistDock
      id="train"
      label="Asistente de entreno"
      cta="Crear mi rutina"
      intro="Dime objetivo, nivel y días y te monto la semana completa."
      panel={panel}
      result={result}
      ready={!!plan && !saved}
      readyText="Tu rutina está lista"
      view={view}
      setView={setView}
    />
  );
}
