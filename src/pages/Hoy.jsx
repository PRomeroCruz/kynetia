import CountUp from '../components/CountUp.jsx';
import { useEffect, useRef, useState } from 'react';
import Ring from '../components/Ring.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { dayPlan, phaseOf, routine, sportsOf } from '../lib/plan.js';
import { dayItems, dayScore, habitOf, hasData, streaks } from '../lib/mission.js';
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
import { goalFormat, goalProgress } from '../lib/progress.js';
import Emblem from '../components/Emblem.jsx';
import { readiness, targetOfDay } from '../lib/readiness.js';
import { nextQuote, quotePool } from '../data/quotes.js';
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
  const pending = reminders(state);
  const weekly = weeklySummary(state, d);
  // Meta principal: la que pusiste al empezar o, si no, el objetivo sin cumplir que vence antes
  const meta = (() => {
    const open = (state.goals || []).map((g) => ({ ...g, p: goalProgress(state, g) })).filter((g) => !g.p.done);
    if (!open.length) return null;
    return open.find((g) => g.main) || [...open].sort((a, b) => ((a.due || '9') < (b.due || '9') ? -1 : 1))[0];
  })();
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

  // Panel «Preparación»: cuánto puedes apretar hoy, qué hay que batir y cómo te sientes
  const readyProps = { state, day, isToday, dayLabel, h, plan, setHabit };
  const ready = <ReadyPanel {...readyProps} />;
  const readySide = <ReadyPanel {...readyProps} side />;
  const readyFixed = <ReadyPanel {...readyProps} side fixed />;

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
        {meta && (
          <a className="hero-goal" href="#progreso" title="Ver tus objetivos">
            <span className="hero-goal-top">
              <small>Tu meta</small>
              <b>{meta.n}</b>
              <span className="hero-goal-now">
                {meta.p.now != null ? `ahora ${goalFormat(meta, meta.p.now)}` : 'aún sin marca'} · {Math.round(meta.p.pct * 100)} %
              </span>
            </span>
            <span className="hero-goal-bar" aria-hidden="true">
              <i style={{ width: `${Math.max(3, Math.round(meta.p.pct * 100))}%` }} />
            </span>
          </a>
        )}
        <div className="lanes" role="img" aria-label={`Semana ${wk} de 20`}>
          {Array.from({ length: 20 }, (_, i) => (
            <i key={i} className={i + 1 < w ? 'done' : i + 1 === w ? 'now' : ''} title={`Semana ${i + 1}`} />
          ))}
        </div>
        {phase && <p className="tip">{phase.tip}</p>}
      </section>

      {weekly && <WeeklyCard data={weekly} />}

      {layout === 'stack' && ready}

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
          {/* Agua */}
          <section className="card">
            <h2>Agua y sueño{isToday ? '' : ` · ${dayLabel}`}</h2>
            <div className="glasses" role="img" style={{ '--n': state.settings.aguaObj }} aria-label={`${h.agua || 0} de ${state.settings.aguaObj} vasos`}>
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
        {readyFixed}
        {page}
      </div>
    );
  if (layout === 'split')
    return (
      <div className="hoy-split">
        {readySide}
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

/* Frase que cambia sola cada 45 s (al azar, según tus deportes y lo que toca hoy).
   Se para con la pestaña oculta y no repite la anterior. */
const QUOTE_EVERY = 45000;
function useRotatingQuote(state, plan) {
  const today = [plan.gym && (routine(plan.gym)?.hyrox || plan.gym === 'HX' ? 'hyrox' : 'gym'), plan.run && 'run', plan.bike && 'bike', plan.swim && 'swim'].filter(Boolean);
  const sports = sportsOf(state);
  const sig = `${sports.join()}|${today.join()}`;
  const [quote, setQuote] = useState(() => nextQuote(quotePool(sports, today)));
  useEffect(() => {
    const pool = quotePool(sports, today);
    setQuote((prev) => (prev && pool.some((x) => x.q === prev.q) ? prev : nextQuote(pool, prev)));
    const id = setInterval(() => {
      if (!document.hidden) setQuote((prev) => nextQuote(pool, prev));
    }, QUOTE_EVERY);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
  return quote;
}

/* Preparación del día: nota de 0 a 100, factores (energía y agujetas se marcan aquí), la cifra a batir y una frase */
function ReadyPanel({ state, day, isToday, dayLabel, h, plan, setHabit, side = false, fixed = false }) {
  const r = readiness(state, day, h);
  const target = targetOfDay(state, plan.gym);
  const quote = useRotatingQuote(state, plan);
  const R = 52;
  const C = 2 * Math.PI * R;
  return (
    <section className={`card ready ready-${r.tone} ${side ? 'lesson-side ready-side' : ''} ${fixed ? 'lesson-fixed' : ''}`} aria-label="Preparación del día">
      <div className="ready-head">
        <p className="eyebrow">{isToday ? 'Preparación de hoy' : `Preparación · ${dayLabel}`}</p>
        <div className="ready-score">
          <svg viewBox="0 0 120 120" className="ready-ring" aria-hidden="true">
            <circle cx="60" cy="60" r={R} className="ready-track" />
            <circle cx="60" cy="60" r={R} className="ready-val" strokeDasharray={C} strokeDashoffset={C * (1 - r.score / 100)} />
          </svg>
          <div className="ready-num">
            <b>{r.score}</b>
            <small>de 100</small>
          </div>
        </div>
        <h2 className="ready-label">{r.label}</h2>
        <p className="ready-tip">{r.tip}</p>
      </div>

      <div className="ready-factors">
        {r.factors.map((f) => (
          <div key={f.key} className="ready-factor">
            <div className="ready-factor-top">
              <span>{f.label}</span>
              <small>{f.text}</small>
            </div>
            {f.key === 'energia' || f.key === 'agujetas' ? (
              <div className="ready-pick" role="group" aria-label={f.key === 'energia' ? 'Energía del 1 al 5' : 'Agujetas del 1 al 5'}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" className={h[f.key] === n ? 'on' : ''} aria-pressed={h[f.key] === n} onClick={() => setHabit(day, { [f.key]: h[f.key] === n ? null : n })}>
                    {n}
                  </button>
                ))}
              </div>
            ) : (
              <span className="ready-bar" aria-hidden="true">
                <i style={{ width: `${Math.round((f.value ?? 0) * 100)}%` }} className={f.value == null ? 'empty' : ''} />
              </span>
            )}
          </div>
        ))}
        {r.missing > 0 && <p className="ready-hint">Marca energía y agujetas (y apunta el sueño en la misión) para afinar la nota.</p>}
      </div>

      <div className="ready-target">
        <p className="eyebrow">A batir hoy</p>
        {target?.name ? (
          <>
            <b>{target.name}</b>
            <div className="ready-target-row">
              <span>
                <small>Última vez</small>
                {target.last ? `${fmt(target.last.kg)} kg × ${target.last.r}` : '—'}
              </span>
              <span className="arrow" aria-hidden="true">
                →
              </span>
              <span className="goal">
                <small>Hoy</small>
                {target.next?.kg ? `${fmt(target.next.kg)} kg` : 'Elige peso'}
              </span>
            </div>
            {target.next?.text && <p className="ready-hint">{target.next.text}</p>}
          </>
        ) : plan.run && plan.run !== 'Descanso' ? (
          <b className="ready-plain">{plan.run}</b>
        ) : target?.routine ? (
          <b className="ready-plain">{target.routine}</b>
        ) : (
          <b className="ready-plain">Descanso: camina, estira y duerme bien.</b>
        )}
      </div>

      {quote && (
        <figure className="ready-quote" key={quote.q} aria-live="polite">
          <blockquote>«{quote.q}»</blockquote>
          <figcaption>{quote.a}</figcaption>
        </figure>
      )}
    </section>
  );
}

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
