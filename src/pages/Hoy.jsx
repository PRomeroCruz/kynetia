import CountUp from '../components/CountUp.jsx';
import { useEffect, useRef, useState } from 'react';
import Ring from '../components/Ring.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { dayPlan, isDeload, phaseOf, routine, sportsOf, weekText } from '../lib/plan.js';
import { dayItems, dayScore, habitOf, hasData, streaks } from '../lib/mission.js';
import {
  DAY_NAMES,
  HYROX_DATE,
  EVENT,
  PLAN_START,
  TOTAL,
  addDays,
  diffDays,
  dowOf,
  formatLong,
  today,
  formatShort,
  weekLabel,
  weekOf,
  weekStart
} from '../lib/dates.js';
import { planProgress } from '../lib/profile.js';

import Icon from '../components/Icon.jsx';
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
  const phase = phaseOf(w);
  const plan = dayPlan(weekOf(day), dowOf(day));
  const h = habitOf(state, day);
  const items = dayItems(state, day);
  const todayItems = isToday ? items : dayItems(state, d);
  const done = items.filter((i) => i.done).length;
  const score = items.length ? done / items.length : 0;
  const streak = streaks(state);
  const daysLeft = Math.max(0, diffDays(d, HYROX_DATE));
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
      <AssistShortcuts />

      {/* Cabecera: tu prueba, cuántos días quedan y cómo vas en el plan. Solo lo importante. */}
      <section className="card hero hero-lite">
        <div className="hero-lite-top">
          <div className="hero-lite-text">
            <p className="eyebrow">
              {weekLabel(w) || (w <= 0 || w <= 20 - TOTAL ? `Empieza el ${formatLong(PLAN_START)}` : 'Plan completado')}
              {weekLabel(w) && phase ? ` · ${phase.n}` : ''}
              {weekLabel(w) && isDeload(w) ? ' · descarga' : ''}
            </p>
            <h2>{EVENT.real ? EVENT.nombre : 'Tu ciclo de entreno'}</h2>
            <p className="mute small cap">{EVENT.real ? formatLong(HYROX_DATE) : `Acaba el ${formatLong(HYROX_DATE)}`}</p>
          </div>
          <div className="hero-days">
            <b>
              <CountUp value={daysLeft} />
            </b>
            <small>{daysLeft === 1 ? 'día' : 'días'}</small>
          </div>
        </div>
        <div className="hero-track" role="img" aria-label={`Llevas el ${Math.round(planProgress(d) * 100)} % del plan`}>
          <i style={{ width: `${Math.max(2, Math.round(planProgress(d) * 100))}%` }} />
        </div>
        <div className="hero-track-labels">
          <span>{formatShort(PLAN_START)}</span>
          <span>{streak.current > 0 ? `Racha de ${streak.current} ${streak.current === 1 ? 'día' : 'días'}` : 'Empieza tu racha hoy'}</span>
          <span>{EVENT.real ? 'Prueba' : 'Fin'}</span>
        </div>
        {weekLabel(w) && (
          <p className="hero-week">
            <b>Esta semana:</b> {weekText(w)}
          </p>
        )}
        {meta && (
          <a className="hero-goal-line" href="#progreso" title="Ver tus objetivos">
            <small>Tu meta</small>
            <b>{meta.n}</b>
            <span>{meta.p.now != null ? `ahora ${goalFormat(meta, meta.p.now)}` : 'aún sin marca'}</span>
          </a>
        )}
      </section>

      {weekly && <WeeklyCard data={weekly} />}

      {layout === 'stack' && ready}

        {/* Semana */}
        <section className="card">
          <div className="row between">
            <h2>{weekLabel(w) || 'Esta semana'}</h2>
            <a className="btn ghost small-btn" href="#plan">
              Ver plan
            </a>
          </div>
          <div className="week">
            {DAY_NAMES.map((name, i) => {
              const dd = addDays(weekStart(w), i);
              const p = dayPlan(w, i);
              const s = dd <= d && hasData(state, dd) ? dayScore(state, dd) : null;
              const label = [p.gym, p.run && p.run !== 'Descanso' ? 'Correr' : null, p.bike ? 'Bici' : null, p.swim ? 'Nadar' : null, p.other ? p.other.split(' · ')[0] : null].filter(Boolean).join(' + ') || 'Descanso';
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
                    {s == null ? '' : s >= 1 ? '✓' : `${Math.round(s * 100)}%`}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

      <div className="hoy-mission">
        {/* Misión del día */}
        <section className={`card mission-card ${isToday ? '' : 'past-day'}`}>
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

/* Horas dormidas: se escriben una vez («7,5») */
function SleepInput({ onSave, notify }) {
  const [v, setV] = useState('');
  const submit = (e) => {
    e.preventDefault();
    const n = parseFloat(String(v).replace(',', '.'));
    if (!Number.isFinite(n) || n < 0 || n > 16) return notify('Pon las horas que has dormido (por ejemplo 7,5)');
    onSave(Math.round(n * 2) / 2);
    notify('Sueño guardado');
  };
  return (
    <form className="inline-form" onSubmit={submit}>
      <input inputMode="decimal" placeholder="Horas" aria-label="Horas dormidas" value={v} onChange={(e) => setV(e.target.value)} />
      <button className="btn small-btn">OK</button>
    </form>
  );
}

/* «Lo siguiente»: una sola cosa que hacer ahora, con su botón */
const SPORT_TAB = { gym: 'gym', run: 'run', bike: 'bike', swim: 'swim', other: 'otros' };
/* Accesos a los asistentes: abren el panel directamente en Entreno o en Comida */
function AssistShortcuts() {
  const links = [
    ['#entreno', 'train', 'pesa', 'Asistente de entreno', 'Te monta la semana según tu objetivo, nivel y días'],
    ['#comida', 'diet', 'gota', 'Asistente de dieta', 'Un día de comidas con los gramos, listo para tu diario']
  ];
  return (
    <nav className="assist-shortcuts" aria-label="Asistentes">
      {links.map(([href, id, icon, b, small]) => (
        <a key={id} className="next-step" href={href} onClick={() => sessionStorage.setItem('kynetia-assist', id)}>
          <span className="next-ico">
            <Icon name={icon} size={20} />
          </span>
          <span className="grow">
            <b>{b}</b>
            <small>{small}</small>
          </span>
          <span className="btn small-btn">Abrir</span>
        </a>
      ))}
    </nav>
  );
}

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
  const weigh = items.find((i) => i.key === 'peso' && !i.done);
  const pick = weigh && hour < 11
    ? { icon: 'balanza', small: 'Lo primero del día', b: 'Pésate en ayunas', href: '#progreso', cta: 'Apuntar' }
    : sport
      ? { icon: sport.key === 'gym' ? 'pesa' : sport.key === 'bike' ? 'bici' : sport.key === 'swim' ? 'gota' : sport.key === 'other' ? 'fuego' : 'ruta', small: 'Lo siguiente', b: `${sport.label}${sport.key === 'gym' ? '' : `: ${sport.detail}`}`, href: '#entreno', tab: SPORT_TAB[sport.key], cta: sport.key === 'gym' ? 'Empezar' : 'Apuntar' }
      : null;
  // Si no hay entreno ni pesaje pendiente, no sale nada (solo la felicitación si ya lo has hecho todo)
  if (!pick && !(items.length && items.every((i) => i.done))) return null;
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
    case 'other':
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
          <a className="btn small-btn primary" href="#entreno" onClick={() => sessionStorage.setItem('kynetia-tab', SPORT_TAB[item.key])}>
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
      // Se apunta una vez (horas que has dormido) y queda registrado
      if (h.sueno != null) return <span className="pill ok">Registrado</span>;
      return <SleepInput onSave={(n) => setHabit(d, { sueno: n })} notify={notify} />;
    case 'comida':
      return (
        <div className="action-pair">
          {onShake && !item.done && (
            <button type="button" className="btn small-btn primary" onClick={onShake} title={`Añadir ${shakeName}`}>
              + {shakeName.split(' ')[0]}
            </button>
          )}
          <a className="btn small-btn" href="#comida" onClick={() => !isToday && sessionStorage.setItem('kynetia-food-day', d)}>
            Apuntar
          </a>
        </div>
      );
    case 'crea':
      // Una vez marcada queda registrada, como el entreno
      if (h.crea) return <span className="pill ok">Registrada</span>;
      return (
        <button type="button" className="btn small-btn" onClick={() => setHabit(d, { crea: true })}>
          Marcar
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
