import { useState } from 'react';
import { useStore } from '../../store/StoreContext.jsx';
import { dayPlan } from '../../lib/plan.js';
import { DAY_NAMES, addDays, dowOf, today, weekLabel, weekOf, weekStart } from '../../lib/dates.js';
import { nf, toNum } from '../../lib/training.js';
import { currentWeight } from '../../lib/nutrition.js';
import HistoryList from '../../components/HistoryList.jsx';
import CenterPicker from '../../components/CenterPicker.jsx';
import { OTHER_SPORTS, activityKcal, otherName } from '../../data/sports.js';

/* Otros deportes: pádel, fútbol, tenis, escalada, yoga… (los del plan y cualquier otro) */
export default function OtherTab() {
  const { state, addItem, removeItem, updateItem, notify } = useStore();
  const d = today();
  const w = weekOf(d);
  const todayPlan = dayPlan(w, dowOf(d));
  const planned = state.plan?.config?.other ? state.plan.config.otherSport : null;
  const [form, setForm] = useState({ d, s: planned || todayPlan.otherKey || 'padel', min: '', km: '', rpe: '', nota: '' });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const list = [...(state.activities || [])].sort((a, b) => (a.d < b.d ? 1 : -1));
  const from = weekStart(w);
  const to = addDays(from, 6);
  const weekList = list.filter((a) => a.d >= from && a.d <= to);
  const kg = currentWeight(state) || 75;
  const weekMin = weekList.reduce((a, x) => a + (x.min || 0), 0);

  function submit(e) {
    e.preventDefault();
    const min = toNum(form.min);
    if (!min) return notify('Pon cuántos minutos has hecho');
    const data = { d: form.d || d, s: form.s, min, km: toNum(form.km), rpe: toNum(form.rpe), nota: form.nota.trim() };
    if (form.editId) updateItem('activities', form.editId, data);
    else addItem('activities', data);
    notify(form.editId ? 'Sesión actualizada' : `${otherName(form.s)} guardado · unas ${activityKcal({ s: form.s, min, rpe: toNum(form.rpe) }, kg)} kcal`);
    setForm({ d, s: form.s, min: '', km: '', rpe: '', nota: '' });
  }

  /* Editar del historial: la sesión entera vuelve al formulario de la izquierda */
  function edit(a) {
    const str = (v) => (v == null ? '' : String(v));
    setForm({ editId: a.id, d: a.d, s: a.s, min: str(a.min), km: str(a.km), rpe: str(a.rpe), nota: a.nota || '' });
    document.getElementById('apuntar-otro')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="sport-layout">
      <section className="card" id="apuntar-otro">
        <h2>{form.editId ? 'Editar sesión' : 'Apuntar otro deporte'}</h2>
        <p className="note">{todayPlan.other ? <>Hoy toca: <b>{todayPlan.other}</b></> : 'Pádel, fútbol, tenis, escalada, yoga… Apunta cualquier actividad: cuenta para tu semana y tu gasto de calorías.'}</p>
        <form className="form form-grid" onSubmit={submit}>
          <div className="full other-sport-pick">
            <span>Deporte</span>
            <CenterPicker value={form.s} options={Object.entries(OTHER_SPORTS).map(([k, o]) => [k, o.n, o.tip])} onChange={(v) => setForm({ ...form, s: v })} label="Deporte" title="¿Qué deporte has hecho?" />
          </div>
          <label>
            Fecha
            <input type="date" value={form.d} onChange={set('d')} />
          </label>
          <label>
            Minutos
            <input inputMode="decimal" placeholder={String(OTHER_SPORTS[form.s]?.min || 60)} value={form.min} onChange={set('min')} />
          </label>
          <label>
            Esfuerzo (1-10)
            <input inputMode="numeric" placeholder="6" value={form.rpe} onChange={set('rpe')} />
          </label>
          <label>
            Km (si aplica)
            <input inputMode="decimal" placeholder="—" value={form.km} onChange={set('km')} />
          </label>
          <label>
            Notas
            <input placeholder="Cómo fue" value={form.nota} onChange={set('nota')} maxLength={120} />
          </label>
          {form.editId && (
            <button type="button" className="btn ghost" onClick={() => setForm({ d, s: form.s, min: '', km: '', rpe: '', nota: '' })}>
              Cancelar
            </button>
          )}
          <button className={`btn primary ${form.editId ? '' : 'full'}`}>{form.editId ? 'Guardar cambios' : 'Guardar'}</button>
        </form>
      </section>

      <div className="sport-side">
        <section className="card">
          <h2>{weekLabel(w) || 'Esta semana'}</h2>
          <p className="big-km">
            {nf(weekMin)} <small>min · {weekList.length} {weekList.length === 1 ? 'sesión' : 'sesiones'}</small>
          </p>
          <ul className="plain-list">
            {DAY_NAMES.map((name, i) => {
              const p = dayPlan(w, i);
              const dd = addDays(from, i);
              const done = list.some((a) => a.d === dd);
              return p.other ? (
                <li key={name} className={`${done ? 'is-done' : ''} ${dd === d ? 'is-today' : ''}`}>
                  <b>{name}</b> <span>{p.other}</span>
                  {done && <i className="done-mark">✓</i>}
                </li>
              ) : null;
            })}
          </ul>
          {!planned && <p className="mute small">Si quieres que tu plan lo incluya, en Plan → Rehacer mi plan marca «Otro deporte» y elige cuántos días.</p>}
        </section>
        <section className="card">
          <h2>Historial</h2>
          <HistoryList
            empty="Aún no has apuntado ninguna actividad."
            onRemove={(id) => removeItem('activities', id)}
            onEditFull={edit}
            items={list.slice(0, 40).map((a) => ({
              raw: a,
              id: a.id,
              d: a.d,
              title: otherName(a.s),
              stats: [a.min && `${nf(a.min)} min`, a.km && `${nf(a.km)} km`, a.rpe && `esfuerzo ${a.rpe}/10`, `${activityKcal(a, kg)} kcal`],
              note: a.nota
            }))}
          />
        </section>
      </div>
    </div>
  );
}
