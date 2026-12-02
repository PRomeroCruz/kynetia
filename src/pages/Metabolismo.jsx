import CountUp from '../components/CountUp.jsx';
import { useEffect, useState } from 'react';
import WeightChart from '../components/WeightChart.jsx';
import Measures from './metabolismo/Measures.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { addDays, diffDays, today } from '../lib/dates.js';
import { currentWeight } from '../lib/nutrition.js';
import { toNum } from '../lib/training.js';
import { GOALS, MIN_FOOD_DAYS, MIN_WEIGHINS, WINDOW, advice, estimate, realTdee, targets, trend, weights } from '../lib/metabolism.js';

const fmt = (n) => Math.round(n).toLocaleString('es-ES');
const kg = (n) => n.toLocaleString('es-ES', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

const PARTS = [
  ['basal', 'Basal', 'Lo que gasta tu cuerpo en reposo'],
  ['vida', 'Día a día', 'Estar de pie, moverte por casa…'],
  ['pasos', 'Pasos', 'Según tu media de pasos'],
  ['entreno', 'Entreno', 'Gimnasio y carrera'],
  ['digestion', 'Digestión', 'Digerir lo que comes (≈10 %)']
];

const TIPS = [
  ['Bebe calorías', 'Tu batido de 900 kcal entra mejor que un plato. Es la forma más fácil de llegar.'],
  ['Densidad calórica', 'Aceite de oliva, frutos secos, crema de cacahuete, avena y arroz suman mucho sin llenar.'],
  ['Más comidas, no más grandes', 'Cinco o seis tomas al día cuestan menos que tres comidas enormes.'],
  ['Ajusta cada dos semanas', 'Mira la tendencia, no el peso de un día. El agua y la sal lo mueven hasta 1 kg.'],
  ['Duerme', 'Dormir poco sube el hambre de lo que no toca y baja el rendimiento.']
];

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
  const month = list.filter((p) => p.d <= addDays(today(), -28)).at(-1);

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
        <div className="segmented" role="radiogroup" aria-label="Objetivo">
          {Object.entries(GOALS).map(([id, g]) => (
            <button key={id} type="button" role="radio" aria-checked={s.objetivo === id} className={s.objetivo === id ? 'on' : ''} onClick={() => updateSettings({ objetivo: id })}>
              <b>{g.label}</b>
              <small>{g.hint}</small>
            </button>
          ))}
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
              </ul>
              <p className="mute small">
                {est.steps.real ? `Media de ${fmt(est.steps.value)} pasos de tus últimos días` : `Con tu objetivo de ${fmt(est.steps.value)} pasos (apunta los pasos en Hoy)`}
                {' · '}
                {est.train.real ? 'entreno según tus sesiones de las últimas 2 semanas.' : 'entreno según lo que marca el plan.'}
              </p>
            </>
          ) : (
            <p className="mute">Rellena tu edad en «Tus datos» para calcular tu gasto basal.</p>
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
      <section className="card">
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
            <small>en 4 semanas</small>
          </div>
          <div>
            <b>{w && s.altura ? kg(w / (s.altura / 100) ** 2) : '—'}</b>
            <small>IMC</small>
          </div>
        </div>
        <WeightChart data={chart} />
      </section>

      <Measures />

      <div className="grid-2">
        {/* Datos */}
        <section className="card">
          <h2>Tus datos</h2>
          <form className="form form-grid" onSubmit={saveData}>
            <label>
              Altura (cm)
              <input inputMode="numeric" value={form.altura} onChange={(e) => setForm({ ...form, altura: e.target.value })} />
            </label>
            <label>
              Edad
              <input inputMode="numeric" value={form.edad} onChange={(e) => setForm({ ...form, edad: e.target.value })} />
            </label>
            <label>
              Sexo
              <select value={form.sexo} onChange={(e) => setForm({ ...form, sexo: e.target.value })}>
                <option value="h">Hombre</option>
                <option value="m">Mujer</option>
              </select>
            </label>
            <label>
              % de grasa (opcional)
              <input inputMode="decimal" placeholder="Si lo sabes" value={form.grasa} onChange={(e) => setForm({ ...form, grasa: e.target.value })} />
            </label>
            <button className="btn primary full">Guardar datos</button>
          </form>
        </section>

        {/* Consejos */}
        <section className="card">
          <h2>Si te cuesta ganar peso</h2>
          <ol className="tips">
            {TIPS.map(([h, p]) => (
              <li key={h}>
                <b>{h}</b>
                <span className="mute">{p}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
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
