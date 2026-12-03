import CountUp from '../components/CountUp.jsx';
import { useEffect, useRef, useState } from 'react';
import Ring from '../components/Ring.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { dayPlan, phaseOf } from '../lib/plan.js';
import { dayItems, dayScore, habitOf, hasData, moodAdvice, streaks } from '../lib/mission.js';
import { DELOAD } from '../data/plan.js';
import {
  DAY_NAMES,
  HYROX_DATE,
  EVENT,
  START,
  addDays,
  diffDays,
  dowOf,
  formatLong,
  today,
  weekOf,
  weekStart
} from '../lib/dates.js';

import Icon from '../components/Icon.jsx';
import { reminders } from '../lib/reminders.js';
import Confetti from '../components/Confetti.jsx';
import { goalProgress } from '../lib/progress.js';
import Emblem from '../components/Emblem.jsx';
import GodStatue, { GODS } from '../components/GodStatue.jsx';
import { LESSONS, lessonIndex } from '../data/lessons.js';
import { useWorkout } from '../store/WorkoutContext.jsx';
import WeeklyCard from '../components/WeeklyCard.jsx';
import { weeklySummary } from '../lib/weekly.js';
import { currentMeal, templateMacros, templatesOf } from '../lib/nutrition.js';

const fmt = (n) => Number(n).toLocaleString('es-ES');

export default function Hoy() {
  const { state, setHabit, setWeight, addFood, notify } = useStore();
  const layout = useLayout();
  const d = today();
  // Día que se está viendo/editando: hoy por defecto, o uno anterior para completar lo olvidado
  const [day, setDay] = useState(d);
  const isToday = day === d;
  const minDay = addDays(d, -30);
  const w = weekOf(d);
  const wk = Math.min(20, Math.max(1, w));
  const phase = phaseOf(w);
  const plan = dayPlan(weekOf(day), dowOf(day));
  const h = habitOf(state, day);
  const items = dayItems(state, day);
  const todayItems = isToday ? items : dayItems(state, d);
  const done = items.filter((i) => i.done).length;
  const score = items.length ? done / items.length : 0;
  const streak = streaks(state);
  const daysLeft = Math.max(0, diffDays(d, HYROX_DATE));
  const advice = moodAdvice(h);
  const pending = reminders(state);
  const weekly = weeklySummary(state, d);
  const dayLabel = isToday ? 'Hoy' : day === addDays(d, -1) ? 'Ayer' : formatLong(day);

  // Celebración al llegar al 80 % de la misión (solo cuando se cruza, no al abrir ni al cambiar de día)
  const [party, setParty] = useState(0);
  const prev = useRef({ day, score });
  useEffect(() => {
    if (prev.current.day === day && prev.current.score < 0.8 && score >= 0.8) {
      setParty((n) => n + 1);
      notify(isToday ? '¡Misión cumplida! Un día más para tu racha' : `Día completado: ${dayLabel.toLowerCase()} ya cuenta para tu racha`);
    }
    prev.current = { day, score };
  }, [day, score, isToday, dayLabel, notify]);

  const shake = templatesOf(state)[0];
  const addShake = () => {
    addFood(day, { n: shake.n, g: null, src: 'tpl', m: currentMeal(), ...templateMacros(state, shake) });
    notify(`Añadido a ${currentMeal()}: ${shake.n}`);
  };

  const page = (
    <div className="page">
      {party > 0 && <Confetti key={party} />}

      <NextStep items={todayItems} />

      {/* Avisos según la hora */}
      {pending.length > 0 && (
        <section className="reminders" aria-label="Avisos">
          {pending.map((r) => (
            <a key={r.key} className="reminder" href={r.href}>
              <span className="rem-icon">
                <Icon name={r.icon} size={18} />
              </span>
              <span className="grow">
                <b>{r.title}</b>
                <small className="mute block">{r.text}</small>
              </span>
            </a>
          ))}
        </section>
      )}

      {/* Cabecera: semana, cuenta atrás y racha */}
      <section className="card hero">
        <div className="row between">
          <span className="pill">
            {w >= 1 && w <= 20 ? `Semana ${w} de 20 · ${phase?.n}` : w < 1 ? `Empieza el ${formatLong(START)}` : 'Plan completado'}
          </span>
          {DELOAD.includes(w) && <span className="pill alt">Semana de descarga</span>}
        </div>
        <div className="hero-row">
          <div className="countdown">
            <span className="big-num">
              <CountUp value={daysLeft} />
            </span>
            <span>
              <b>días</b>
              <br />
              {EVENT.real ? `para ${EVENT.nombre}` : 'para terminar el ciclo'}
            </span>
          </div>
          <div className="hero-streak">
            <span className="stat-num">
              {streak.current} <small>{streak.current === 1 ? 'día' : 'días'}</small>
            </span>
            <small>racha actual · mejor {streak.best}</small>
          </div>
        </div>
        <div className="lanes" aria-label={`Semana ${wk} de 20`}>
          {Array.from({ length: 20 }, (_, i) => (
            <i key={i} className={i + 1 < w ? 'done' : i + 1 === w ? 'now' : ''} title={`Semana ${i + 1}`} />
          ))}
        </div>
        {phase && <p className="tip">{phase.tip}</p>}
      </section>

      {weekly && <WeeklyCard data={weekly} />}

      {layout === 'stack' && <Lesson />}

      <div className="grid-2">
        {/* Misión del día */}
        <section className={`card ${isToday ? '' : 'past-day'}`}>
          <div className="day-nav mission-nav">
            <button type="button" className="icon-btn" aria-label="Día anterior" disabled={day <= minDay} onClick={() => setDay(addDays(day, -1))}>
              ‹
            </button>
            <div className="day-title">
              <b className="cap">{dayLabel}</b>
              {isToday ? (
                <small className="mute">¿Olvidaste algo? Ve a ayer</small>
              ) : (
                <button type="button" className="link-btn" onClick={() => setDay(d)}>
                  Volver a hoy
                </button>
              )}
            </div>
            <button type="button" className="icon-btn" aria-label="Día siguiente" disabled={isToday} onClick={() => setDay(addDays(day, 1))}>
              ›
            </button>
          </div>
          <div className="mission-head">
            <Ring value={score} size={116}>
              <b className="ring-num">{Math.round(score * 100)}%</b>
              <small>
                {done}/{items.length}
              </small>
            </Ring>
            <div>
              <h2>{isToday ? 'Misión de hoy' : 'Misión de ese día'}</h2>
              <p className="mute small cap">{formatLong(day)}</p>
              <p className="small">
                {!isToday
                  ? 'Estás editando un día pasado: apunta lo que se te olvidó y se recalcula la racha.'
                  : score >= 1
                  ? 'Misión cumplida. Hoy has hecho todo lo que tocaba.'
                  : score >= 0.8
                    ? 'Día ganado: cuenta para la racha. A por el 100 %.'
                    : 'Llega al 80 % para sumar un día más a la racha.'}
              </p>
            </div>
          </div>
          {plan.note && plan.note !== 'Descanso' && <p className="note">{plan.note}</p>}
          <ul className="mission">
            {items.map((it) => (
              <li key={it.key} className={it.done ? 'done' : ''}>
                <span className="check" aria-hidden="true" />
                <div className="grow">
                  <b>{it.label}</b>
                  <small>{it.detail}</small>
                </div>
                <MissionAction item={it} d={day} isToday={isToday} h={h} setHabit={setHabit} setWeight={setWeight} notify={notify} onShake={shake ? addShake : null} shakeName={shake?.n} />
              </li>
            ))}
          </ul>
        </section>

        <div className="stack">
          {/* Cómo estás */}
          <section className="card">
            <h2>{isToday ? '¿Cómo estás hoy?' : `¿Cómo estabas? · ${dayLabel}`}</h2>
            <Scale label="Energía" value={h.energia} onChange={(v) => setHabit(day, { energia: v })} />
            <Scale label="Agujetas" value={h.agujetas} onChange={(v) => setHabit(day, { agujetas: v })} />
            {advice ? (
              <p className="note">{advice}</p>
            ) : (
              <p className="mute small">Puntúa del 1 al 5 y te digo si hoy toca apretar o bajar.</p>
            )}
          </section>

          {/* Agua */}
          <section className="card">
            <h2>Agua y sueño{isToday ? '' : ` · ${dayLabel}`}</h2>
            <div className="glasses" style={{ '--n': state.settings.aguaObj }} aria-label={`${h.agua || 0} de ${state.settings.aguaObj} vasos`}>
              {Array.from({ length: state.settings.aguaObj }, (_, i) => (
                <i key={i} className={i < (h.agua || 0) ? 'on' : ''} />
              ))}
            </div>
            <div className="row between small">
              <span>
                {h.agua || 0} de {state.settings.aguaObj} vasos · {fmt(((h.agua || 0) * 0.25).toFixed(2) * 1)} L
              </span>
              <span>
                Sueño: <b>{h.sueno != null ? `${fmt(h.sueno)} h` : '—'}</b>
              </span>
            </div>
          </section>

          {/* Semana */}
          <section className="card">
            <div className="row between">
              <h2>Semana {wk}</h2>
              <a className="btn ghost small-btn" href="#plan">
                Ver plan
              </a>
            </div>
            <div className="week">
              {DAY_NAMES.map((name, i) => {
                const dd = addDays(weekStart(wk), i);
                const p = dayPlan(wk, i);
                const s = dd <= d && hasData(state, dd) ? dayScore(state, dd) : null;
                const label = [p.gym, p.run && p.run !== 'Descanso' ? 'Correr' : null, p.bike ? 'Bici' : null, p.swim ? 'Nadar' : null].filter(Boolean).join(' + ') || 'Descanso';
                return (
                  <button
                    key={name}
                    type="button"
                    className={`day ${dd === d ? 'today' : ''} ${dd === day && !isToday ? 'sel' : ''}`}
                    disabled={dd > d || dd < minDay}
                    title={dd <= d ? 'Ver y editar este día' : undefined}
                    onClick={() => setDay(dd)}
                  >
                    <b>{name}</b>
                    <small>{label}</small>
                    <span className="day-score" style={{ '--p': s == null ? 0 : Math.round(s * 100) }}>
                      {s == null ? '' : `${Math.round(s * 100)}%`}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <GoalsMini state={state} />
        </div>
      </div>
    </div>
  );

  // En pantallas anchas la lección va en una columna a la izquierda, a todo el alto
  if (layout === 'gutter')
    return (
      <div className="hoy-gutter">
        <Lesson side fixed />
        {page}
      </div>
    );
  if (layout === 'split')
    return (
      <div className="hoy-split">
        <Lesson side />
        {page}
      </div>
    );
  return page;
}

/* Tus objetivos más cercanos (o un acceso rápido para crearlos) */
function GoalsMini({ state }) {
  const open = () => sessionStorage.setItem('kynetia-goals', 'suggest');
  const list = (state.goals || [])
    .map((g) => ({ g, p: goalProgress(state, g) }))
    .filter((x) => !x.p.done)
    .sort((a, b) => (a.g.due || '9999') < (b.g.due || '9999') ? -1 : 1)
    .slice(0, 3);
  return (
    <section className="card">
      <div className="row between">
        <h2 className="no-margin">Objetivos</h2>
        <a className="btn ghost small-btn" href="#progreso" onClick={open}>
          {list.length ? 'Ver todos' : 'Añadir'}
        </a>
      </div>
      {list.length ? (
        <ul className="goals goals-mini">
          {list.map(({ g, p }) => (
            <li key={g.id}>
              <div className="row between">
                <b>{g.n}</b>
                <small className="mute">{Math.round(p.pct * 100)} %</small>
              </div>
              <div className="meter-track">
                <i style={{ width: `${Math.max(2, p.pct * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mute small">
          Aún no tienes objetivos.{' '}
          <a href="#progreso" onClick={open}>
            Elige unos sugeridos con un toque
          </a>
          .
        </p>
      )}
    </section>
  );
}

/* «Lo siguiente»: una sola cosa que hacer ahora, con su botón */
const SPORT_TAB = { gym: 'gym', run: 'run', bike: 'bike', swim: 'swim' };
function NextStep({ items }) {
  const { draft, counts } = useWorkout();
  if (draft)
    return (
      <a className="next-step live" href="#entreno" onClick={() => sessionStorage.setItem('kynetia-tab', 'gym')}>
        <span className="next-ico">
          <Icon name="pesa" size={20} />
        </span>
        <span className="grow">
          <small>Estás entrenando</small>
          <b>
            {draft.rn} · {counts.done}/{counts.total} series
          </b>
        </span>
        <span className="btn small-btn primary">Seguir</span>
      </a>
    );
  const sport = items.find((i) => SPORT_TAB[i.key] && !i.done);
  const hour = new Date().getHours();
  const food = items.find((i) => (i.key === 'prot' || i.key === 'kcal') && !i.done);
  const water = items.find((i) => i.key === 'agua' && !i.done);
  const weigh = items.find((i) => i.key === 'peso' && !i.done);
  const pick = weigh && hour < 11
    ? { icon: 'balanza', small: 'Lo primero del día', b: 'Pésate en ayunas', href: '#progreso', cta: 'Apuntar' }
    : sport
      ? { icon: sport.key === 'gym' ? 'pesa' : sport.key === 'bike' ? 'bici' : sport.key === 'swim' ? 'gota' : 'ruta', small: 'Lo siguiente', b: `${sport.label}${sport.key === 'gym' ? '' : `: ${sport.detail}`}`, href: '#entreno', tab: SPORT_TAB[sport.key], cta: sport.key === 'gym' ? 'Empezar' : 'Apuntar' }
      : food
        ? { icon: 'comida', small: 'Lo siguiente', b: `Comida: ${food.detail}`, href: '#comida', cta: 'Ver guía' }
        : water
          ? { icon: 'gota', small: 'Lo siguiente', b: `Agua: ${water.detail}`, href: null, cta: null }
          : null;
  if (!pick)
    return (
      <div className="next-step done">
        <span className="next-ico">
          <Emblem kind="laurel" size={26} />
        </span>
        <span className="grow">
          <small>Lo siguiente</small>
          <b>Hoy lo tienes todo hecho. Descansa como un campeón.</b>
        </span>
      </div>
    );
  const Tag = pick.href ? 'a' : 'div';
  return (
    <Tag
      className="next-step"
      href={pick.href || undefined}
      onClick={() => {
        if (pick.tab) sessionStorage.setItem('kynetia-tab', pick.tab);
        if (pick.href === '#comida') sessionStorage.setItem('kynetia-food-view', 'guia');
      }}
    >
      <span className="next-ico">
        <Icon name={pick.icon} size={20} />
      </span>
      <span className="grow">
        <small>{pick.small}</small>
        <b>{pick.b}</b>
      </span>
      {pick.cta && <span className="btn small-btn primary">{pick.cta}</span>}
    </Tag>
  );
}

/* Lección del día de los antiguos (griegos y romanos), con medallón animado */
const roman = (n) =>
  [[40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].reduce((acc, [v, r]) => {
    while (n >= v) {
      acc += r;
      n -= v;
    }
    return acc;
  }, '');
/* stack: tarjeta normal · split: columna izquierda dentro de la página · gutter: en el hueco libre de la izquierda */
const MQ_SPLIT = '(min-width: 1100px)';
const MQ_GUTTER = '(min-width: 1720px)';
function useLayout() {
  const get = () => (typeof window === 'undefined' || !window.matchMedia ? 'stack' : window.matchMedia(MQ_GUTTER).matches ? 'gutter' : window.matchMedia(MQ_SPLIT).matches ? 'split' : 'stack');
  const [v, setV] = useState(get);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const on = () => setV(get());
    const a = window.matchMedia(MQ_SPLIT);
    const b = window.matchMedia(MQ_GUTTER);
    a.addEventListener('change', on);
    b.addEventListener('change', on);
    return () => {
      a.removeEventListener('change', on);
      b.removeEventListener('change', on);
    };
  }, []);
  return v;
}

function Lesson({ side = false, fixed = false }) {
  const [n, setN] = useState(0);
  const i = lessonIndex(n);
  const l = LESSONS[i];
  const god = GODS.find((x) => x.id === l.g) || GODS[i % GODS.length];
  return (
    <section className={`card lesson ${side ? 'lesson-side' : ''} ${fixed ? 'lesson-fixed' : ''}`} aria-label="Lección de los antiguos">
      <div className="lesson-hero" aria-hidden="true">
        <div className="lesson-coin" key={i}>
          <GodStatue god={god} size="100%" />
        </div>
        {side && (
          <div className="lesson-god" key={`g${i}`}>
            <span className="lesson-greek">{god.greek}</span>
            <b>{god.name}</b>
            <small>{god.role}</small>
          </div>
        )}
      </div>
      <div className="lesson-body">
        <div className="lesson-top">
          <p className="eyebrow">
            Lección de los antiguos
            <span className="lesson-god-tag" title={god.role} data-role={god.role}>
              <i>{god.greek}</i> {god.name}
            </span>
          </p>
          <span className="lesson-num">
            {roman(i + 1)} <i>/</i> {roman(LESSONS.length)}
          </span>
        </div>
        <figure className="lesson-fig" key={`q${i}`}>
          <span className="lesson-mark" aria-hidden="true">“</span>
          <blockquote>{l.q}</blockquote>
          <figcaption>
            <span className="lesson-rule" aria-hidden="true" />
            <span className="lesson-author">
              {l.a}
              {l.s && <small>{l.s}</small>}
            </span>
            <span className="lesson-rule" aria-hidden="true" />
          </figcaption>
        </figure>
        <div className="lesson-apply" key={`a${i}`}>
          <div className="lesson-apply-head">
            <span className="lesson-apply-ico" aria-hidden="true">
              <Icon name="fuego" size={16} />
            </span>
            <small>Para hoy</small>
          </div>
          <p>{l.l}</p>
        </div>
        <div className="lesson-nav">
          <button type="button" aria-label="Lección anterior" onClick={() => setN(n - 1)}>
            ‹
          </button>
          <div className="lesson-track" aria-hidden="true">
            <i style={{ width: `${((i + 1) / LESSONS.length) * 100}%` }} />
          </div>
          <button type="button" aria-label="Lección siguiente" onClick={() => setN(n + 1)}>
            ›
          </button>
        </div>
      </div>
      <div className="lesson-frieze" aria-hidden="true" />
    </section>
  );
}

/* Acción de cada tarea de la misión */
function MissionAction({ item, d, isToday, h, setHabit, setWeight, notify, onShake, shakeName }) {
  const [value, setValue] = useState('');

  switch (item.key) {
    case 'swim':
    case 'bike': {
      const flag = `${item.key}Done`;
      if (item.done && !h[flag]) return <span className="pill ok">Registrado</span>;
      if (h[flag])
        return (
          <button type="button" className="btn small-btn ok" onClick={() => setHabit(d, { [flag]: null })} title="Quitar la marca">
            Hecho
          </button>
        );
      return (
        <div className="action-pair">
          <a className="btn small-btn primary" href="#entreno" onClick={() => sessionStorage.setItem('kynetia-tab', item.key)}>
            Apuntar
          </a>
          <button type="button" className="btn small-btn" aria-label={`Marcar ${item.label.toLowerCase()} como hecha`} onClick={() => setHabit(d, { [flag]: true })}>
            ✓
          </button>
        </div>
      );
    }
    case 'gym':
    case 'run': {
      const flag = item.key === 'gym' ? 'gymDone' : 'runDone';
      if (item.done && !h[flag]) return <span className="pill ok">Registrado</span>;
      if (h[flag])
        return (
          <button type="button" className="btn small-btn ok" onClick={() => setHabit(d, { [flag]: null })} title="Quitar la marca">
            Hecho
          </button>
        );
      return (
        <div className="action-pair">
          <a
            className="btn small-btn primary"
            href="#entreno"
            onClick={() => sessionStorage.setItem('kynetia-tab', item.key === 'gym' ? 'gym' : 'run')}
          >
            {item.key === 'gym' ? 'Empezar' : 'Apuntar'}
          </a>
          <button type="button" className="btn small-btn" aria-label="Marcar como hecho sin registrar" title="Marcar como hecho" onClick={() => setHabit(d, { [flag]: true })}>
            ✓
          </button>
        </div>
      );
    }
    case 'agua':
      return (
        <Stepper
          onMinus={() => setHabit(d, { agua: Math.max(0, (h.agua || 0) - 1) })}
          onPlus={() => setHabit(d, { agua: (h.agua || 0) + 1 })}
          label="vaso"
        />
      );
    case 'sueno':
      return (
        <Stepper
          onMinus={() => setHabit(d, { sueno: Math.max(0, (h.sueno ?? 7) - 0.5) })}
          onPlus={() => setHabit(d, { sueno: Math.min(14, (h.sueno ?? 7) + 0.5) })}
          label="media hora"
        />
      );
    case 'prot':
      return (
        <a className="btn small-btn" href="#comida" onClick={() => !isToday && sessionStorage.setItem('kynetia-food-day', d)}>
          Comida
        </a>
      );
    case 'kcal':
      return (
        <div className="action-pair">
          {onShake && (
            <button type="button" className="btn small-btn primary" onClick={onShake} title={`Añadir ${shakeName}`}>
              + {shakeName.split(' ')[0]}
            </button>
          )}
          <a className="btn small-btn" href="#comida" onClick={() => !isToday && sessionStorage.setItem('kynetia-food-day', d)}>
            Comida
          </a>
        </div>
      );
    case 'crea':
      return (
        <button type="button" className={`btn small-btn ${h.crea ? 'ok' : ''}`} aria-pressed={!!h.crea} onClick={() => setHabit(d, { crea: !h.crea })}>
          {h.crea ? 'Tomada' : 'Marcar'}
        </button>
      );
    case 'pasos':
    case 'peso': {
      const isSteps = item.key === 'pasos';
      if (!isSteps && item.done) return null;
      const submit = (e) => {
        e.preventDefault();
        const n = parseFloat(String(value).replace(',', '.'));
        if (isSteps) {
          if (!Number.isFinite(n) || n < 0 || n > 100000) return notify('Pon un número de pasos válido');
          setHabit(d, { pasos: Math.round(n) });
          notify('Pasos guardados');
        } else {
          if (!Number.isFinite(n) || n < 30 || n > 250) return notify('Pon un peso válido');
          setWeight(d, Math.round(n * 10) / 10);
          notify('Peso guardado');
        }
        setValue('');
      };
      return (
        <form className="inline-form" onSubmit={submit}>
          <input
            inputMode={isSteps ? 'numeric' : 'decimal'}
            placeholder={isSteps ? 'Pasos' : 'kg'}
            aria-label={isSteps ? 'Pasos del día' : 'Peso del día'}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <button className="btn small-btn">OK</button>
        </form>
      );
    }
    default:
      return null;
  }
}

function Stepper({ onMinus, onPlus, label }) {
  return (
    <div className="stepper">
      <button type="button" className="btn small-btn" onClick={onMinus} aria-label={`Quitar ${label}`}>
        −
      </button>
      <button type="button" className="btn small-btn" onClick={onPlus} aria-label={`Añadir ${label}`}>
        +
      </button>
    </div>
  );
}

function Scale({ label, value, onChange }) {
  return (
    <div className="scale">
      <span>{label}</span>
      <div className="scale-btns">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            className={value === n ? 'on' : ''}
            aria-pressed={value === n}
            onClick={() => onChange(value === n ? null : n)}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}
