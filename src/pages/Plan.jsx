import { otherName } from '../data/sports.js';
import { useState } from 'react';
import PlanWizard from './plan/PlanWizard.jsx';
import EventPicker from '../components/EventPicker.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { SPLITS, PRIORITIES } from '../lib/generator.js';
import { DEFAULT_TEMPLATE, dayPlan, isDeload, kmPlan, phaseOf, planPhases, planRoutines, routineName, weekText } from '../lib/plan.js';
import { DAY_NAMES, DEFAULT_EVENT, EVENT, HYROX_DATE, OFFSET, PLAN_START, TOTAL, addDays, formatLong, formatShort, today, weekOf, weekStart } from '../lib/dates.js';

export default function Plan() {
  const current = weekOf(today());
  const { state, setState, notify } = useStore();
  const [wizard, setWizard] = useState(false);
  const [editEvent, setEditEvent] = useState(null);

  function saveEvent() {
    const e = editEvent;
    if (e.tipo !== 'ninguna' && !e.fecha) return notify('Elige la fecha de la prueba');
    const evento = e.tipo === 'ninguna' ? { tipo: 'ninguna', inicio: today() } : { tipo: e.tipo, nombre: (e.nombre || '').trim() || 'Mi prueba', fecha: e.fecha, inicio: today() };
    setState((s) => ({ ...s, settings: { ...s.settings, evento }, daySwaps: {} }));
    setEditEvent(null);
    notify('Plan recalculado para tu prueba');
  }
  const cfg = state.plan?.config;
  const template = state.plan?.template || DEFAULT_TEMPLATE;
  const routines = planRoutines();
  // Tus semanas: si la prueba está cerca, el plan es más corto (semana 1 = esta semana)
  const weeks = Array.from({ length: TOTAL }, (_, i) => OFFSET + i + 1);
  const uw = (w) => w - OFFSET;
  const phases = planPhases();
  const cu = uw(current); // tu semana actual (1…TOTAL)
  const phaseNow = phases.find((p) => cu >= p.from && cu <= p.to);
  const phaseIdx = (w) => phases.find((p) => uw(w) >= p.from && uw(w) <= p.to)?.i ?? 0;

  return (
    <div className="page">
      {wizard && <PlanWizard onClose={() => setWizard(false)} />}

      <section className="card event-card">
        <div className="row between">
          <div>
            <p className="eyebrow">Tu prueba</p>
            <h2 className="no-margin">{EVENT.real ? EVENT.nombre : 'Sin prueba · ciclos de 20 semanas'}</h2>
            <p className="mute small no-margin">
              {EVENT.real ? `${formatLong(HYROX_DATE)} · ` : ''}tu plan de {TOTAL} semanas va del {formatShort(PLAN_START)} al {formatShort(addDays(PLAN_START, TOTAL * 7 - 1))}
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
            <div key={DAY_NAMES[i]} className={t.gym || t.run || t.swim || t.bike || t.other ? '' : 'day-off'}>
              <b>{DAY_NAMES[i]}</b>
              {t.gym && <span className="wiz-gym">{routines[t.gym]?.n}</span>}
              {t.run && <span className="wiz-run">{t.run === 'sat' ? (cfg && !cfg.hyrox ? 'Tirada larga' : 'Larga / rondas') : 'Carrera'}</span>}
              {t.bike && <span className="wiz-bike">{t.bike === 'long' ? 'Bici larga' : 'Bici'}</span>}
              {t.swim && <span className="wiz-swim">Natación</span>}
              {t.other && <span className="wiz-other">{otherName(t.other)}</span>}
              {!t.gym && !t.run && !t.swim && !t.bike && !t.other && <span className="mute">Descanso</span>}
            </div>
          ))}
        </div>
        {template.some((t) => t.gym) && (
          <p className="mute small plan-routines-link">
            Las rutinas de gimnasio, con sus ejercicios, se ven y se editan en{' '}
            <a href="#entreno" onClick={() => sessionStorage.setItem('kynetia-tab', 'gym')}>
              Entreno → Gimnasio
            </a>
            .
          </p>
        )}
      </section>

      <section className="card">
        <div className="row between plan-weeks-head">
          <div>
            <h2 className="no-margin">Tus {TOTAL} semanas</h2>
            <p className="mute small no-margin">Cada bloque es una semana. El color es la fase; el punto, una semana de descarga (menos volumen para recuperar).</p>
          </div>
        </div>

        {/* Esta semana, explicada */}
        {cu >= 1 && cu <= TOTAL && phaseNow && (
          <div className="plan-now">
            <span className={`plan-now-badge ph${phaseNow.i}`}>{cu}</span>
            <div className="grow">
              <p className="eyebrow no-margin">
                Estás en la semana {cu} de {TOTAL} · fase {phaseNow.n} ({cu - phaseNow.from + 1} de {phaseNow.to - phaseNow.from + 1})
              </p>
              <b>{weekText(current)}</b>
              <p className="mute small no-margin">
                {isDeload(current) ? 'Semana de descarga: haz una serie menos por ejercicio y corre suave. ' : ''}
                {phaseNow.tip}
              </p>
            </div>
          </div>
        )}
        {cu < 1 && <p className="note">Tu plan empieza el {formatLong(PLAN_START)}. Hasta entonces, entrena como en la semana 1.</p>}

        <div className="plan-track" role="group" aria-label={`Semana ${cu} de ${TOTAL}`} style={{ gridTemplateColumns: `repeat(${TOTAL}, 1fr)` }}>
          {weeks.map((w) => {
            const pi = phaseIdx(w);
            return (
              <span
                key={w}
                className={`ph${pi} ${w < current ? 'past' : ''} ${w === current ? 'now' : ''} ${isDeload(w) ? 'deload' : ''}`}
                title={`Semana ${uw(w)} · ${phaseOf(w)?.n || ''}${isDeload(w) ? ' · descarga' : ''}`}
              >
                {w === current && <i className="you">Estás aquí</i>}
                <em className="wk-tick">{uw(w)}</em>
              </span>
            );
          })}
        </div>
        <div className="phase-list" style={{ gridTemplateColumns: `repeat(${phases.length}, minmax(0, 1fr))` }}>
          {phases.map((p) => {
            const on = cu >= p.from && cu <= p.to;
            return (
              <div key={`${p.n}${p.from}`} className={on ? 'on' : ''}>
                <span className={`dot ph${p.i}`} />
                <span className="grow">
                  <b>{p.n}</b>
                  <small className="mute block">{p.to > p.from ? `Semanas ${p.from}-${p.to}` : `Semana ${p.from}`}</small>
                </span>
              </div>
            );
          })}
        </div>

        {weeks.map((w) => (
          <details key={w} className={`week-row ${w === current ? 'is-now' : ''} ${w < current ? 'is-past' : ''}`} open={w === current}>
            <summary>
              <span className="wk-num">{uw(w)}</span>
              <span className="wk-main">
                <b>
                  Semana {uw(w)}
                  {w === current && <em>Ahora</em>}
                </b>
                <small>
                  {formatShort(weekStart(w))} · {phaseOf(w)?.n}
                  {isDeload(w) ? ' · descarga' : ''}
                </small>
              </span>
              {kmPlan(w) > 0 && weekText(w).includes('carrera') && <span className="wk-km">{kmPlan(w)} km</span>}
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
                    {p.other && <span className="other">{p.other}</span>}
                    {p.note && <small className="mute">{p.note}</small>}
                  </div>
                );
              })}
            </div>
          </details>
        ))}
      </section>

    </div>
  );
}
