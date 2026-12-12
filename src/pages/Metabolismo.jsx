import CountUp from '../components/CountUp.jsx';
import { useEffect, useState } from 'react';
import WeightChart from '../components/WeightChart.jsx';
import Measures from './metabolismo/Measures.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { addDays, diffDays, today, formatShort } from '../lib/dates.js';
import { currentWeight } from '../lib/nutrition.js';
import { toNum } from '../lib/training.js';
import Icon from '../components/Icon.jsx';
import { GOALS, MIN_FOOD_DAYS, MIN_WEIGHINS, WINDOW, advice, estimate, realTdee, targets, trend, weights } from '../lib/metabolism.js';

const fmt = (n) => Math.round(n).toLocaleString('es-ES');
const kg = (n) => n.toLocaleString('es-ES', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

const PARTS = [
  ['basal', 'Basal', 'Lo que gasta tu cuerpo en reposo'],
  ['vida', 'Día a día', 'Estar de pie, moverte por casa…'],
  ['pasos', 'Pasos', 'Según tu media de pasos'],
  ['entreno', 'Entreno', 'Gimnasio, carrera, bici, natación y otros deportes'],
  ['digestion', 'Digestión', 'Digerir lo que comes (≈10 %)']
];

/* Claves según el objetivo: [icono, título, texto] */
const TIPS = {
  volumen: [
    ['gota', 'Bebe calorías', 'Un batido con leche, avena y crema de cacahuete entra mejor que un plato más.'],
    ['fuego', 'Densidad calórica', 'Aceite de oliva, frutos secos, avena y arroz suman mucho sin llenar.'],
    ['plato', 'Más tomas, no más grandes', 'Cinco o seis comidas al día cuestan menos que tres enormes.'],
    ['progreso', 'Ajusta cada 2 semanas', 'Mira la tendencia, no el peso de un día: el agua y la sal lo mueven hasta 1 kg.'],
    ['luna', 'Duerme 7-9 h', 'Dormir poco baja el rendimiento y frena la ganancia de músculo.']
  ],
  definir: [
    ['plato', 'Medio plato de verdura', 'Sacia mucho con muy pocas calorías.'],
    ['pesa', 'Proteína en cada comida', 'Te ayuda a no perder músculo mientras bajas grasa.'],
    ['ruta', 'Muévete más', 'Los pasos queman más de lo que parece y no dan hambre.'],
    ['progreso', 'Paciencia', 'Entre 0,3 y 0,7 kg por semana: más rápido suele ser músculo y agua.'],
    ['luna', 'Duerme bien', 'Con sueño corto hay más hambre de lo que no toca.']
  ],
  mantener: [
    ['calendario', 'Horarios parecidos', 'Comer a horas similares ayuda a no picar.'],
    ['pesa', 'Proteína repartida', 'En 4-5 tomas al día para recomponer: más músculo, misma báscula.'],
    ['progreso', 'Vigila la tendencia', 'Si sube o baja más de 1 kg en 2 semanas, ajusta los hidratos.'],
    ['fuego', 'Entrena con progresión', 'Sube peso o repeticiones poco a poco para cambiar el cuerpo.'],
    ['luna', 'Duerme', 'El descanso es parte del entreno.']
  ]
};

export default function Metabolismo() {
  const { state, updateSettings, setWeight, notify } = useStore();
  const s = state.settings;
  const [form, setForm] = useState({ altura: s.altura ?? '', edad: s.edad ?? '', sexo: s.sexo, grasa: s.grasa ?? '' });
  const [peso, setPeso] = useState('');

  useEffect(() => {
    setForm({ altura: s.altura ?? '', edad: s.edad ?? '', sexo: s.sexo, grasa: s.grasa ?? '' });
  }, [s.altura, s.edad, s.sexo, s.grasa]);

  const w = currentWeight(state);
  const est = estimate(state);
  const real = realTdee(state);
  const t = targets(state);
  const tip = advice(state, real);
  const list = weights(state);
  const chart = trend(list).filter((p) => diffDays(p.d, today()) <= 90);
  const last7 = list.filter((p) => diffDays(p.d, today()) < 7);
  const avg7 = last7.length ? last7.reduce((a, p) => a + p.peso, 0) / last7.length : null;
  // Cambio en 4 semanas; si aún no llevas 4 semanas, desde tu primer pesaje
  const month = list.filter((p) => p.d <= addDays(today(), -28)).at(-1) || (list.length > 1 && list[0].d < today() ? list[0] : null);
  const sinceLabel = month && month.d > addDays(today(), -28) ? `desde el ${formatShort(month.d)}` : 'en 4 semanas';

  function saveData(e) {
    e.preventDefault();
    const altura = toNum(form.altura);
    const edad = toNum(form.edad);
    const grasa = toNum(form.grasa);
    if (!altura || altura < 120 || altura > 230) return notify('Pon tu altura en cm');
    if (!edad || edad < 14 || edad > 99) return notify('Pon tu edad');
    updateSettings({ altura, edad: Math.round(edad), sexo: form.sexo, grasa: grasa && grasa > 3 && grasa < 60 ? grasa : null });
    notify('Datos guardados');
  }

  function saveWeight(e) {
    e.preventDefault();
    const n = toNum(peso);
    if (!n || n < 30 || n > 250) return notify('Pon un peso válido');
    setWeight(today(), Math.round(n * 10) / 10);
    setPeso('');
    notify('Peso de hoy guardado');
  }

  const toAjustes = () => sessionStorage.setItem('kynetia-perfil-tab', 'ajustes');

  // Desde Hoy («Pésate en ayunas»): baja hasta el peso y deja el cursor puesto
  useEffect(() => {
    if (sessionStorage.getItem('kynetia-focus') !== 'peso') return undefined;
    const t = setTimeout(() => {
      sessionStorage.removeItem('kynetia-focus'); // se borra al usarlo (si el efecto se repite, no se pierde)
      const box = document.getElementById('pesar');
      box?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      box?.querySelector('input')?.focus({ preventScroll: true });
    }, 350);
    return () => clearTimeout(t);
  }, []);
  const source = { real: 'Calculado con tu metabolismo real', formula: 'Estimado con tus datos y tu actividad', peso: 'Aproximado: completa tus datos para afinarlo' };

  return (
    <div className="page">
      {/* Resumen */}
      <section className="card hero-card">
        <div className="meta-hero">
          <div>
            <p className="eyebrow">Tu gasto diario</p>
            {t ? (
              <>
                <p className="mega">
                  <CountUp value={t.tdee} /> <small>kcal</small>
                </p>
                <p className="mute small">{source[t.source]}</p>
              </>
            ) : (
              <p className="mute">Apunta tu peso (aquí abajo) para empezar.</p>
            )}
          </div>
          {t && (
            <div className="target-box">
              <p className="eyebrow">Para {GOALS[s.objetivo]?.label.toLowerCase() || 'volumen limpio'}</p>
              <p className="target-k">
                {fmt(t.k)} <small>kcal al día</small>
              </p>
              <div className="macro-chips">
                <span>
                  <b>{t.p} g</b> proteína
                </span>
                <span>
                  <b>{t.c} g</b> hidratos
                </span>
                <span>
                  <b>{t.f} g</b> grasa
                </span>
              </div>
            </div>
          )}
        </div>
        <div className="goal-line">
          <span>
            Objetivo: <b>{GOALS[s.objetivo]?.label || 'Volumen limpio'}</b> · {s.altura ? `${s.altura} cm` : 'sin altura'} · {s.edad ? `${s.edad} años` : 'sin edad'}
          </span>
          <a className="btn ghost small-btn" href="#perfil" onClick={toAjustes}>
            Cambiar mis datos
          </a>
        </div>
      </section>

      <div className="grid-2">
        {/* Desglose */}
        <section className="card">
          <h2>De dónde sale tu gasto</h2>
          {est ? (
            <>
              <div className="kcal-stack" role="img" aria-label={PARTS.map(([k, l]) => `${l} ${est.parts[k]} kcal`).join(', ')}>
                {PARTS.map(([k], i) => (
                  <i key={k} className={`s${i}`} style={{ flexGrow: est.parts[k] }} />
                ))}
              </div>
              <ul className="legend-list">
                {PARTS.map(([k, l, d], i) => (
                  <li key={k}>
                    <i className={`sw s${i}`} />
                    <span className="grow">
                      <b>{l}</b>
                      <small className="mute block">{d}</small>
                    </span>
                    <span className="num">{fmt(est.parts[k])} kcal</span>
                  </li>
                ))}
                <li className="legend-total">
                  <span className="grow">
                    <b>Total según la fórmula</b>
                  </span>
                  <span className="num">{fmt(est.total)} kcal</span>
                </li>
              </ul>
              {real && Math.abs(real.tdee - est.total) > est.total * 0.05 && (
                <p className="note small">
                  Con lo que comes y cómo cambia tu peso, tu gasto <b>real</b> es de {fmt(real.tdee)} kcal ({real.tdee > est.total ? 'más' : 'menos'} que la fórmula). La app usa el real para tus objetivos; este desglose es orientativo.
                </p>
              )}
              <p className="mute small">
                {est.steps.real ? `Media de ${fmt(est.steps.value)} pasos de tus últimos días` : `Con tu objetivo de ${fmt(est.steps.value)} pasos (apunta los pasos en Hoy)`}
                {' · '}
                {est.train.real ? 'entreno según tus sesiones de las últimas 2 semanas.' : 'entreno según lo que marca el plan.'}
              </p>
            </>
          ) : (
            <p className="mute">Pon tu edad en Perfil → Ajustes → Tus datos para calcular tu gasto basal.</p>
          )}
        </section>

        {/* Metabolismo real */}
        <section className="card">
          <h2>Tu metabolismo real</h2>
          {real.ready ? (
            <>
              <div className="real-row">
                <div>
                  <p className="mega small-mega">{fmt(real.tdee)}</p>
                  <small className="mute">kcal reales al día</small>
                </div>
                {est && (
                  <p className={`delta ${real.tdee >= est.total ? 'tone-up' : 'tone-down'}`}>
                    {real.tdee >= est.total ? '+' : ''}
                    {Math.round(((real.tdee - est.total) / est.total) * 100)} %<small>frente a la fórmula</small>
                  </p>
                )}
              </div>
              <p>
                Comes de media <b>{fmt(real.intake)} kcal</b> y tu peso cambia <b>{real.kgWeek >= 0 ? '+' : ''}{kg(real.kgWeek)} kg</b> por semana.
                {est && real.tdee > est.total * 1.08 && ' Tu metabolismo es más rápido de lo normal: la app ya lo tiene en cuenta en tus objetivos.'}
              </p>
              {tip && <p className={`advice tone-${tip.tone}`}>{tip.text}</p>}
            </>
          ) : (
            <>
              <p>
                Comparando lo que comes con cómo cambia tu peso, la app calcula cuánto gastas de verdad. Así sabremos cuánto de rápido es tu metabolismo.
              </p>
              <div className="progress-pair">
                <Progress label="Días con la comida apuntada" value={real.progress.foodDays} max={MIN_FOOD_DAYS} />
                <Progress label="Pesajes" value={real.progress.weighins} max={MIN_WEIGHINS} />
              </div>
              <p className="mute small">Se mira lo de los últimos {WINDOW} días. Pésate en ayunas, después del baño, 3 veces por semana.</p>
            </>
          )}
        </section>
      </div>

      {/* Peso */}
      <section className="card" id="pesar">
        <div className="row between">
          <h2 className="no-margin">Peso</h2>
          <form className="weigh-form" onSubmit={saveWeight}>
            <input inputMode="decimal" placeholder={w ? kg(w) : 'kg'} aria-label="Peso de hoy en kg" value={peso} onChange={(e) => setPeso(e.target.value)} />
            <button className="btn primary">Pesarme hoy</button>
          </form>
        </div>
        <div className="stat-row">
          <div>
            <b>{w ? kg(w) : '—'}</b>
            <small>último (kg)</small>
          </div>
          <div>
            <b>{avg7 ? kg(avg7) : '—'}</b>
            <small>media 7 días</small>
          </div>
          <div>
            <b>{month && w ? `${w - month.peso >= 0 ? '+' : ''}${kg(w - month.peso)}` : '—'}</b>
            <small>{sinceLabel}</small>
          </div>
          <div>
            <b>{w && s.altura ? kg(w / (s.altura / 100) ** 2) : '—'}</b>
            <small>IMC</small>
          </div>
        </div>
        <WeightChart data={chart} />
      </section>

      <Measures />

      <GoalKeys state={state} goal={s.objetivo || 'volumen'} toAjustes={toAjustes} />
    </div>
  );
}

/* Claves de cada objetivo: pestañas con los 3 objetivos, tus números para cada uno y sus 5 claves */
function GoalKeys({ state, goal, toAjustes }) {
  const [tab, setTab] = useState(goal);
  useEffect(() => setTab(goal), [goal]);
  const t = targets(state);
  const peso = currentWeight(state);
  const g = GOALS[tab] || GOALS.volumen;
  const kcal = t ? Math.round((t.tdee + g.delta) / 50) * 50 : null;
  // Ritmo ideal: % de tu peso a la semana pasado a kilos
  const [lo, hi] = g.rate.map((r) => (peso ? Math.abs((r * peso) / 100) : null)).sort((x, y) => x - y);
  const rateText = !peso ? '—' : tab === 'mantener' ? `± ${kg(hi)} kg` : `${tab === 'definir' ? '−' : '+'}${kg(lo)} a ${kg(hi)} kg`;
  const nums = [
    ['Calorías al día', kcal ? `${fmt(kcal)} kcal` : '—', t ? (g.delta ? `${g.delta > 0 ? '+' : '−'}${Math.abs(g.delta)} sobre tu gasto (${fmt(t.tdee)})` : `Igual que tu gasto (${fmt(t.tdee)})`) : 'Apunta tu peso para calcularlas'],
    ['Proteína al día', peso ? `${Math.round(peso * g.prot)} g` : '—', `${kg(g.prot)} g por kilo de peso`],
    ['Ritmo semanal', rateText, tab === 'mantener' ? 'Más o menos estable' : tab === 'definir' ? 'Bajar sin perder músculo' : 'Ganar con la mínima grasa']
  ];
  return (
    <section className="card tips-card">
      <div className="row between tips-head">
        <div>
          <p className="eyebrow no-margin">Claves para conseguirlo</p>
          <h2 className="no-margin">{g.label}</h2>
          <p className="mute small no-margin">{g.hint}</p>
        </div>
        <a className="btn ghost small-btn" href="#perfil" onClick={toAjustes}>
          Cambiar mi objetivo
        </a>
      </div>
      <div className="tips-tabs" role="tablist" aria-label="Objetivos">
        {Object.entries(GOALS).map(([k, x]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
            {x.label}
            {k === goal && <small>Tu objetivo</small>}
          </button>
        ))}
      </div>
      <div className="tips-body">
        <div className="tips-nums">
          {nums.map(([l, v, h]) => (
            <div key={l}>
              <small>{l}</small>
              <b>{v}</b>
              <span>{h}</span>
            </div>
          ))}
        </div>
        <ol className="tips-list">
          {(TIPS[tab] || TIPS.volumen).map(([icon, h, p]) => (
            <li key={h}>
              <span className="tip-ico">
                <Icon name={icon} size={18} />
              </span>
              <div>
                <b>{h}</b>
                <small>{p}</small>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Progress({ label, value, max }) {
  return (
    <div className="meter">
      <div className="meter-top">
        <span>{label}</span>
        <span className="num">
          <b>{Math.min(value, max)}</b> / {max}
        </span>
      </div>
      <div className="meter-track">
        <i style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
      </div>
    </div>
  );
}
