import { useState } from 'react';
import { DELOAD, KM_PLAN, PHASES } from '../data/plan.js';
import PlanWizard from './plan/PlanWizard.jsx';
import EventPicker from '../components/EventPicker.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { SPLITS, PRIORITIES } from '../lib/generator.js';
import { useGuide } from '../components/Guide.jsx';
import { DEFAULT_TEMPLATE, dayPlan, phaseOf, planRoutines, routineName } from '../lib/plan.js';
import { DAY_NAMES, DEFAULT_EVENT, EVENT, HYROX_DATE, START, addDays, formatLong, formatShort, today, weekOf, weekStart } from '../lib/dates.js';

export default function Plan() {
  const current = weekOf(today());
  const { open } = useGuide();
  const { state, setState, notify } = useStore();
  const [wizard, setWizard] = useState(false);
  const [editEvent, setEditEvent] = useState(null);

  function saveEvent() {
    const e = editEvent;
    if (e.tipo !== 'ninguna' && !e.fecha) return notify('Elige la fecha de la prueba');
    const evento = e.tipo === 'ninguna' ? { tipo: 'ninguna', inicio: today() } : { tipo: e.tipo, nombre: (e.nombre || '').trim() || 'Mi prueba', fecha: e.fecha };
    setState((s) => ({ ...s, settings: { ...s.settings, evento }, daySwaps: {} }));
    setEditEvent(null);
    notify('Plan recalculado para tu prueba');
  }
  const cfg = state.plan?.config;
  const template = state.plan?.template || DEFAULT_TEMPLATE;
  const routines = planRoutines();

  return (
    <div className="page">
      {wizard && <PlanWizard onClose={() => setWizard(false)} />}

      <section className="card event-card">
        <div className="row between">
          <div>
            <p className="eyebrow">Tu prueba</p>
            <h2 className="no-margin">{EVENT.real ? EVENT.nombre : 'Sin prueba · ciclos de 20 semanas'}</h2>
            <p className="mute small no-margin">
              {EVENT.real ? `${formatLong(HYROX_DATE)} · ` : ''}el plan va del {formatShort(START)} al {formatShort(addDays(START, 139))}
            </p>
          </div>
          {!editEvent && (
            <button type="button" className="btn" onClick={() => setEditEvent({ ...(state.settings.evento || DEFAULT_EVENT) })}>
              Cambiar prueba
            </button>
          )}
        </div>
        {editEvent && (
          <div className="event-edit">
            <EventPicker value={editEvent} onChange={setEditEvent} />
            <div className="row">
              <button type="button" className="btn primary" onClick={saveEvent}>
                Guardar y recalcular
              </button>
              <button type="button" className="btn ghost" onClick={() => setEditEvent(null)}>
                Cancelar
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="card my-plan">
        <div className="row between">
          <div>
            <p className="eyebrow">Tu plan</p>
            <h2 className="no-margin">{cfg ? (cfg.gym === false ? `Plan de ${[cfg.run && 'carrera', cfg.bike && 'ciclismo', cfg.swim && 'natación'].filter(Boolean).join(', ') || 'entreno'}` : `${SPLITS[cfg.split].label} · ${cfg.days} días`) : 'Torso / Pierna · 6 días (por defecto)'}</h2>
            <p className="mute small no-margin">
              {cfg
                ? [cfg.gym !== false && cfg.prio.length ? `Prioridad: ${cfg.prio.map((p) => PRIORITIES[p].toLowerCase()).join(', ')}` : 'Sin prioridad', cfg.gym === false && 'sin gimnasio', cfg.run && 'correr', cfg.bike && 'ciclismo', cfg.hyrox && 'Hyrox', cfg.swim && 'natación'].filter(Boolean).join(' · ')
                : 'Prioridad: pecho, hombros, brazos y pierna · correr · Hyrox · natación'}
            </p>
          </div>
          <div className="row">
            {cfg && (
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setState((s) => ({ ...s, plan: null }));
                  notify('Vuelves al plan por defecto');
                }}
              >
                Plan por defecto
              </button>
            )}
            <button type="button" className="btn primary" onClick={() => setWizard(true)}>
              {cfg ? 'Rehacer mi plan' : 'Crear mi plan a medida'}
            </button>
          </div>
        </div>
        <div className="wiz-week compact-week">
          {template.map((t, i) => (
            <div key={DAY_NAMES[i]} className={t.gym || t.run || t.swim || t.bike ? '' : 'day-off'}>
              <b>{DAY_NAMES[i]}</b>
              {t.gym && <span className="wiz-gym">{routines[t.gym]?.n}</span>}
              {t.run && <span className="wiz-run">{t.run === 'sat' ? (cfg && !cfg.hyrox ? 'Tirada larga' : 'Larga / rondas') : 'Carrera'}</span>}
              {t.bike && <span className="wiz-bike">{t.bike === 'long' ? 'Bici larga' : 'Bici'}</span>}
              {t.swim && <span className="wiz-swim">Natación</span>}
              {!t.gym && !t.run && !t.swim && !t.bike && <span className="mute">Descanso</span>}
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>Las 20 semanas</h2>
        <div className="plan-track" role="group" aria-label={`Semana ${current} de 20`}>
          {Array.from({ length: 20 }, (_, i) => i + 1).map((w) => {
            const pi = PHASES.findIndex((p) => w >= p.a && w <= p.b);
            return (
              <span
                key={w}
                className={`ph${pi} ${w < current ? 'past' : ''} ${w === current ? 'now' : ''} ${DELOAD.includes(w) ? 'deload' : ''}`}
                title={`Semana ${w} · ${PHASES[pi].n}${DELOAD.includes(w) ? ' · descarga' : ''}`}
              >
                {w === current && <i className="you">Estás aquí</i>}
              </span>
            );
          })}
        </div>
        <div className="phase-list">
          {PHASES.map((p, i) => {
            const on = current >= p.a && current <= p.b;
            return (
              <div key={p.n} className={on ? 'on' : ''}>
                <span className={`dot ph${i}`} />
                <span className="grow">
                  <b>{p.n}</b>
                  <small className="mute block">
                    Semana{p.b > p.a ? `s ${p.a}-${p.b}` : ` ${p.a}`}
                  </small>
                </span>
              </div>
            );
          })}
        </div>
        {phaseOf(Math.min(20, Math.max(1, current))) && (
          <p className="phase-tip">
            <b>{phaseOf(Math.min(20, Math.max(1, current))).n}:</b> {phaseOf(Math.min(20, Math.max(1, current))).tip}
          </p>
        )}

        {Array.from({ length: 20 }, (_, i) => i + 1).map((w) => (
          <details key={w} className={`week-row ${w === current ? 'is-now' : ''} ${w < current ? 'is-past' : ''}`} open={w === current}>
            <summary>
              <span className="wk-num">{w}</span>
              <span className="wk-main">
                <b>
                  Semana {w}
                  {w === current && <em>Ahora</em>}
                </b>
                <small>
                  {formatShort(weekStart(w))} · {phaseOf(w).n}
                  {DELOAD.includes(w) ? ' · descarga' : ''}
                </small>
              </span>
              {KM_PLAN[w] > 0 && <span className="wk-km">{KM_PLAN[w]} km</span>}
            </summary>
            <div className="week-days">
              {DAY_NAMES.map((name, i) => {
                const p = dayPlan(w, i);
                return (
                  <div key={name}>
                    <b>
                      {name} {formatShort(addDays(weekStart(w), i))}
                    </b>
                    {p.gym && <span>{`${p.gym} · ${routineName(p.gym)}`}</span>}
                    {p.run && <span className="run">{p.run}</span>}
                    {p.bike && <span className="bike">{p.bike}</span>}
                    {p.swim && <span className="swim">{p.swim}</span>}
                    {p.note && <small className="mute">{p.note}</small>}
                  </div>
                );
              })}
            </div>
          </details>
        ))}
      </section>

      <section className="card">
        <h2>Rutinas</h2>
        <div className="routines">
          {Object.entries(routines).map(([code, r]) => (
            <div key={code} className="routine">
              <h3>
                <span className="code">{code}</span> {r.n}
              </h3>
              <ul>
                {r.ex.map(([name, sets, reps]) => (
                  <li key={name}>
                    <button type="button" className="link-text" onClick={() => open(name)}>
                      {name}
                    </button>
                    <span className="num">
                      {sets} × {reps}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mute small">
          Deja 1-2 repeticiones en recámara. Cuando llegues al tope del rango en todas las series, sube el peso.
        </p>
      </section>
    </div>
  );
}
