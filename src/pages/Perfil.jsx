import { useEffect, useRef, useState } from 'react';
import Avatar from '../components/Avatar.jsx';
import Icon from '../components/Icon.jsx';
import Logo from '../components/Logo.jsx';
import { GOALS } from '../lib/metabolism.js';
import { currentWeight } from '../lib/nutrition.js';
import { streaks } from '../lib/mission.js';
import { EVENT, HYROX_DATE, diffDays, formatShort, weekLabel, weekOf } from '../lib/dates.js';
import { sportsOf } from '../lib/plan.js';
import { planProgress, recentActivity, runRecords, storageSize, topLifts, totalTonnes } from '../lib/profile.js';
import { nf, pace } from '../lib/training.js';
import pkg from '../../package.json';
import { useConfirm } from '../components/Confirm.jsx';
import Heatmap from '../components/Heatmap.jsx';
import { badges, recentGrid } from '../lib/progress.js';
import { useInstall } from '../hooks/useInstall.js';
import AccountCard from './perfil/AccountCard.jsx';
import { downloadExcel } from '../lib/export.js';
import { useAccount } from '../store/AccountContext.jsx';
import { notifyPending } from '../lib/reminders.js';
import { subscribePush, testPush, unsubscribePush, pushStatus } from '../lib/push.js';
import { useStore } from '../store/StoreContext.jsx';
import { resizeAvatar } from '../lib/image.js';
import { hevyToWorkouts } from '../lib/hevy.js';
import { uid } from '../lib/id.js';
import { parseGpx } from '../lib/gpx.js';
import { today } from '../lib/dates.js';

const TABS = [
  ['resumen', 'Resumen'],
  ['ajustes', 'Ajustes'],
  ['datos', 'Datos y copia']
];

export default function Perfil() {
  const { state, setState, updateSettings, importData, addItem, notify } = useStore();
  const { settings } = state;
  const [form, setForm] = useState({ nombre: settings.nombre, bio: settings.bio });
  const [goals, setGoals] = useState({ aguaObj: settings.aguaObj, pasosObj: settings.pasosObj, suenoObj: settings.suenoObj });
  const [body, setBody] = useState({ altura: settings.altura ?? '', edad: settings.edad ?? '', sexo: settings.sexo || 'h', grasa: settings.grasa ?? '', objetivo: settings.objetivo || 'volumen' });
  useEffect(() => {
    setBody({ altura: settings.altura ?? '', edad: settings.edad ?? '', sexo: settings.sexo || 'h', grasa: settings.grasa ?? '', objetivo: settings.objetivo || 'volumen' });
  }, [settings.altura, settings.edad, settings.sexo, settings.grasa, settings.objetivo]);
  const confirm = useConfirm();
  const inst = useInstall();
  const account = useAccount();
  const notifSupported = typeof Notification !== 'undefined';
  const [tab, setTab] = useState(() => sessionStorage.getItem('kynetia-perfil-tab') || 'resumen');
  const fileRef = useRef(null);

  // Si los datos cambian desde fuera (por ejemplo, al restaurar una copia), actualiza el formulario
  useEffect(() => {
    setForm({ nombre: settings.nombre, bio: settings.bio });
  }, [settings.nombre, settings.bio]);

  const d = today();
  const peso = currentWeight(state);
  const streak = streaks(state);
  const week = weekOf(d);
  const daysLeft = Math.max(0, diffDays(d, HYROX_DATE));
  const km = state.runs.reduce((a, r) => a + (r.km || 0), 0);
  const lifts = topLifts(state);
  const runRec = runRecords(state);
  const activity = recentActivity(state);
  const progress = planProgress(d);
  const grid = recentGrid(state, 12);
  const medals = badges(state);
  const earned = medals.filter((b) => b.done);

  const sports = sportsOf(state);
  const stats = [
    { icon: 'pesa', label: 'Sesiones de gimnasio', value: state.workouts.length },
    { icon: 'ruta', label: 'Km corridos', value: nf(km) },
    { icon: 'trofeo', label: 'Toneladas levantadas', value: nf(totalTonnes(state)) },
    { icon: 'fuego', label: `Días seguidos · tu mejor racha: ${streak.best}`, value: `${streak.current} ${streak.current === 1 ? 'día' : 'días'}` },
    { icon: 'calendario', label: 'Días apuntados', value: Object.keys(state.habits).length },
    { icon: 'balanza', label: 'Pesajes', value: state.body.filter((b) => b.peso != null).length },
    sports.includes('bike') || (state.rides || []).length
      ? { icon: 'bici', label: 'Km en bici', value: nf(Math.round((state.rides || []).reduce((a, r) => a + (r.km || 0), 0))) }
      : sports.includes('hyrox')
        ? { icon: 'cronometro', label: 'Tests Hyrox', value: state.hyroxTests.length + state.hyroxSims.length }
        : { icon: 'gota', label: 'Metros nadados', value: nf((state.swims || []).reduce((a, x) => a + (x.m || 0), 0)) },
    { icon: 'ejercicios', label: 'Rutinas y ejercicios propios', value: state.customRoutines.length + state.customExercises.length }
  ];


  const [pushState, setPushState] = useState(null); // null | 'ok' | 'sw' | 'server' | 'login'
  // Al abrir Ajustes con los avisos encendidos, mira si este dispositivo ya está suscrito
  useEffect(() => {
    if (settings.avisos && account.user) pushStatus().then((st) => st === 'ok' && setPushState('ok')).catch(() => {});
  }, [settings.avisos, account.user]);

  async function toggleAvisos() {
    if (settings.avisos) {
      updateSettings({ avisos: false });
      unsubscribePush().catch(() => {});
      setPushState(null);
      notify('Avisos desactivados');
      return;
    }
    if (!notifSupported) return notify('Este navegador no permite avisos');
    const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (perm !== 'granted') return notify('Sin permiso: actívalo en los ajustes del navegador');
    updateSettings({ avisos: true });
    // Con cuenta, además, avisos aunque la app esté cerrada
    if (account.user) {
      const r = await subscribePush().catch(() => ({ ok: false, reason: 'server' }));
      setPushState(r.ok ? 'ok' : r.reason);
    } else setPushState('login');
    notify('Avisos activados');
    notifyPending({ ...state, settings: { ...settings, avisos: true } });
  }

  async function onInstall() {
    const ok = await inst.install();
    notify(ok ? 'Kynetia instalada' : 'Instalación cancelada');
  }

  const changeTab = (t) => {
    setTab(t);
    sessionStorage.setItem('kynetia-perfil-tab', t);
  };

  async function onPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      updateSettings({ avatar: await resizeAvatar(file) });
      notify('Foto actualizada');
    } catch {
      notify('No se ha podido leer la imagen');
    }
  }

  function onSave(e) {
    e.preventDefault();
    const nombre = form.nombre.trim();
    if (!nombre) {
      notify('Escribe tu nombre');
      return;
    }
    updateSettings({ nombre, bio: form.bio.trim().slice(0, 80) });
    if (account.user && account.user.name !== nombre) account.changeName(nombre).catch(() => {});
    notify('Perfil guardado');
  }

  /* Guarda todos tus datos de una vez (perfil, cuerpo, objetivo y metas del día) */
  function onSaveAll(e) {
    e.preventDefault();
    const nombre = form.nombre.trim();
    if (!nombre) return notify('Escribe tu nombre');
    const n = (v) => parseFloat(String(v).replace(',', '.'));
    const agua = Math.round(n(goals.aguaObj));
    const pasos = Math.round(n(goals.pasosObj));
    const sueno = n(goals.suenoObj);
    if (!(agua >= 1 && agua <= 30 && pasos >= 1000 && pasos <= 50000 && sueno >= 4 && sueno <= 12)) return notify('Revisa tus metas del día: algún valor no es válido');
    const altura = n(body.altura);
    const edad = n(body.edad);
    const grasa = n(body.grasa);
    if (body.altura !== '' && !(altura >= 120 && altura <= 230)) return notify('La altura va en cm (entre 120 y 230)');
    if (body.edad !== '' && !(edad >= 14 && edad <= 99)) return notify('Revisa tu edad');
    updateSettings({
      nombre,
      bio: form.bio.trim().slice(0, 80),
      aguaObj: agua,
      pasosObj: pasos,
      suenoObj: sueno,
      objetivo: body.objetivo,
      sexo: body.sexo,
      ...(altura ? { altura: Math.round(altura) } : {}),
      ...(edad ? { edad: Math.round(edad) } : {}),
      grasa: grasa > 3 && grasa < 60 ? grasa : null
    });
    if (account.user && account.user.name !== nombre) account.changeName(nombre).catch(() => {});
    notify('Datos guardados');
  }

  function onSaveGoals(e) {
    e.preventDefault();
    const n = (v) => parseFloat(String(v).replace(',', '.'));
    const agua = Math.round(n(goals.aguaObj));
    const pasos = Math.round(n(goals.pasosObj));
    const sueno = n(goals.suenoObj);
    if (!(agua >= 1 && agua <= 30 && pasos >= 1000 && pasos <= 50000 && sueno >= 4 && sueno <= 12)) {
      notify('Revisa los objetivos: algún valor no es válido');
      return;
    }
    updateSettings({ aguaObj: agua, pasosObj: pasos, suenoObj: sueno });
    notify('Objetivos guardados');
  }

  function onExport() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kynetia-${today()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    updateSettings({ lastBackup: today() });
    notify('Copia descargada');
  }

  async function onImport(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || typeof data !== 'object' || !data.settings) throw new Error();
      importData(data);
      notify('Datos restaurados');
    } catch {
      notify('El archivo no es una copia de Kynetia');
    }
  }

  /* GPX (Strava, Garmin…): según el archivo va a carrera o a bici */
  async function onGpx(e) {
    const files = [...(e.target.files || [])];
    e.target.value = '';
    let runs = 0;
    let rides = 0;
    for (const f of files) {
      try {
        const g = parseGpx(await f.text());
        if (!g.km) throw new Error('No se ha podido medir la distancia.');
        const base = { d: g.d || today(), km: g.km, min: g.min, nota: g.name ? `GPX: ${g.name}` : 'Importado de GPX' };
        if (g.sport === 'bike') {
          addItem('rides', { ...base, t: 'Rodaje', desnivel: g.desnivel || null });
          rides += 1;
        } else {
          addItem('runs', { ...base, t: 'Suave' });
          runs += 1;
        }
      } catch (err) {
        notify(`${f.name}: ${err.message}`);
      }
    }
    if (runs || rides) notify(`Importado: ${[runs && `${runs} ${runs === 1 ? 'carrera' : 'carreras'}`, rides && `${rides} ${rides === 1 ? 'salida en bici' : 'salidas en bici'}`].filter(Boolean).join(' y ')}`);
  }

  /* Historial de Hevy (CSV): se añade a tus entrenos sin duplicar */
  async function onHevy(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const r = hevyToWorkouts(await file.text(), state.workouts, uid);
      if (!r.workouts.length) return notify(r.skipped ? 'Ya tenías todos esos entrenos importados' : 'No hay entrenos de fuerza en ese archivo');
      setState((s) => {
        const known = new Set(s.customExercises.map((x) => x.n));
        const nuevos = r.custom.filter((n) => !known.has(n)).map((n) => ({ n, m: [], u: 'kg', rest: 90, steps: [] }));
        return { ...s, workouts: [...s.workouts, ...r.workouts], customExercises: [...s.customExercises, ...nuevos] };
      });
      notify(`${r.workouts.length} entrenos importados de Hevy${r.custom.length ? ` · ${r.custom.length} ejercicios nuevos en «Mis ejercicios»` : ''}`);
    } catch (err) {
      notify(err.message || 'No se ha podido leer el archivo');
    }
  }

  return (
    <div className="page profile-layout">
      {/* Tarjeta de perfil */}
      <aside className="card profile-card">
        <div className="cover" aria-hidden="true" />
        <PhotoMenu fileRef={fileRef} onPhoto={onPhoto} hasPhoto={!!settings.avatar} onRemove={() => { updateSettings({ avatar: null }); notify('Foto eliminada'); }} />
        <h1 className="profile-name">{settings.nombre || 'Tu perfil'}</h1>
        <p className="mute profile-bio">{settings.bio || 'Entrena. Registra. Evoluciona.'}</p>
        <div className="chips-row">
          <span className="chip gold">{GOALS[settings.objetivo]?.label || 'Volumen limpio'}</span>
          {EVENT.real && <span className="chip">{EVENT.nombre}</span>}
          {weekLabel(week) && <span className="chip">{weekLabel(week)}</span>}
        </div>

        <dl className="body-row">
          <div>
            <dt>Peso</dt>
            <dd>{peso ? `${nf(peso)} kg` : '—'}</dd>
          </div>
          <div>
            <dt>Altura</dt>
            <dd>{settings.altura ? `${settings.altura} cm` : '—'}</dd>
          </div>
          <div>
            <dt>Edad</dt>
            <dd>{settings.edad ? `${settings.edad} años` : '—'}</dd>
          </div>
        </dl>

        <div className="plan-progress">
          <div className="row between">
            <span className="small mute">{EVENT.real ? `Camino a ${EVENT.nombre}` : 'Ciclo de 20 semanas'}</span>
            <span className="small">
              <b>{daysLeft}</b> días
            </span>
          </div>
          <div className="meter-track">
            <i style={{ width: `${Math.max(2, progress * 100)}%` }} />
          </div>
          <span className="small mute">{Math.round(progress * 100)} % del plan completado</span>
        </div>

      </aside>

      <div className="profile-main">
        <div className="tabs" role="tablist" aria-label="Secciones del perfil">
          {TABS.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => changeTab(id)}>
              {label}
            </button>
          ))}
        </div>

        {tab === 'resumen' && (
          <>
            <section className="kpi-grid">
              {stats.map((s) => (
                <div key={s.label} className="kpi">
                  <span className="kpi-icon">
                    <Icon name={s.icon} size={18} />
                  </span>
                  <b>{s.value}</b>
                  <small>{s.label}</small>
                </div>
              ))}
            </section>

            <div className="grid-2">
              <section className="card">
                <div className="row between">
                  <h2 className="no-margin">Constancia</h2>
                  <span className="pill">
                    Racha de {streak.current} {streak.current === 1 ? 'día' : 'días'} · mejor {streak.best}
                  </span>
                </div>
                <p className="mute small">Las últimas 12 semanas. Cada cuadro es un día de la misión.</p>
                <Heatmap weeks={grid} />
              </section>

              <section className="card">
                <div className="row between">
                  <h2 className="no-margin">Logros</h2>
                  <a className="btn ghost small-btn" href="#progreso">
                    Ver todos
                  </a>
                </div>
                <p className="mute small">
                  {earned.length} de {medals.length} conseguidos
                </p>
                <div className="medal-row">
                  {[...earned, ...medals.filter((b) => !b.done)].slice(0, 8).map((b) => (
                    <span key={b.id} className={`medal ${b.done ? 'on' : ''}`} title={`${b.name}: ${b.desc}`}>
                      <Icon name={b.icon} size={18} />
                    </span>
                  ))}
                </div>
                <div className="meter-track">
                  <i style={{ width: `${Math.max(2, (earned.length / medals.length) * 100)}%` }} />
                </div>
              </section>
            </div>

            <div className="grid-2">
              <section className="card">
                <h2>Mejores marcas</h2>
                {lifts.length ? (
                  <ol className="records">
                    {lifts.map((l, i) => (
                      <li key={l.n}>
                        <span className="rank">{i + 1}</span>
                        <span className="grow">
                          <b>{l.n}</b>
                          <small className="mute block">
                            {nf(l.kg)} kg × {l.r} · {formatShort(l.d)}
                          </small>
                        </span>
                        <span className="num accent-num">{nf(l.v)} kg</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mute">Cuando guardes sesiones de gimnasio, aquí salen tus 5 mejores levantamientos (1RM estimado).</p>
                )}
                {runRec && (
                  <div className="run-records">
                    <div>
                      <small className="mute">Carrera más larga</small>
                      <b>{nf(runRec.longest.km)} km</b>
                    </div>
                    {runRec.fastest && (
                      <div>
                        <small className="mute">Mejor ritmo</small>
                        <b>{pace(runRec.fastest.km, runRec.fastest.min)}</b>
                      </div>
                    )}
                  </div>
                )}
              </section>

              <section className="card">
                <h2>Actividad reciente</h2>
                {activity.length ? (
                  <ul className="timeline">
                    {activity.map((a, i) => (
                      <li key={i}>
                        <span className="tl-icon">
                          <Icon name={a.icon} size={16} />
                        </span>
                        <span className="grow">
                          <b>{a.title}</b>
                          <small className="mute block">{a.detail}</small>
                        </span>
                        <small className="mute">{a.d === d ? 'Hoy' : formatShort(a.d)}</small>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mute">Todavía no hay nada apuntado. Empieza por la misión de hoy.</p>
                )}
              </section>
            </div>
          </>
        )}

        {tab === 'ajustes' && (
          <div className="settings">
            <form className="card settings-card" onSubmit={onSaveAll}>
              <div className="settings-head">
                <div>
                  <h2 className="no-margin">Tus datos</h2>
                  <p className="mute small no-margin">Con ellos calculo tus calorías, tu proteína, tu plan y tus avisos.</p>
                </div>
                <button className="btn primary settings-save" type="submit">
                  Guardar cambios
                </button>
              </div>

              <div className="settings-row">
                <div className="settings-label">
                  <span className="settings-ico">
                    <Icon name="perfil" size={18} />
                  </span>
                  <div>
                    <b>Perfil</b>
                    <small>Cómo apareces en la app.</small>
                  </div>
                </div>
                <div className="settings-fields two">
                  <label>
                    Nombre
                    <input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} autoComplete="given-name" maxLength={40} />
                  </label>
                  <label>
                    Frase de perfil
                    <input value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Entrena. Registra. Evoluciona." maxLength={80} />
                  </label>
                </div>
              </div>

              <div className="settings-row">
                <div className="settings-label">
                  <span className="settings-ico">
                    <Icon name="balanza" size={18} />
                  </span>
                  <div>
                    <b>Cuerpo</b>
                    <small>Para tu gasto diario. El peso se apunta en Hoy o en Progreso.</small>
                  </div>
                </div>
                <div className="settings-fields body-fields">
                  <label>
                    Altura
                    <span className="unit-field">
                      <input inputMode="numeric" value={body.altura} onChange={(e) => setBody({ ...body, altura: e.target.value })} />
                      <i>cm</i>
                    </span>
                  </label>
                  <label>
                    Edad
                    <span className="unit-field">
                      <input inputMode="numeric" value={body.edad} onChange={(e) => setBody({ ...body, edad: e.target.value })} />
                      <i>años</i>
                    </span>
                  </label>
                  <label>
                    Grasa
                    <span className="unit-field">
                      <input inputMode="decimal" placeholder="—" value={body.grasa} onChange={(e) => setBody({ ...body, grasa: e.target.value })} />
                      <i>%</i>
                    </span>
                  </label>
                  <div className="field-label sex-field">
                    <span>Sexo</span>
                    <div className="sex-pick" role="radiogroup" aria-label="Sexo">
                      {[
                        ['h', 'Hombre'],
                        ['m', 'Mujer']
                      ].map(([id, label]) => (
                        <button key={id} type="button" role="radio" aria-checked={body.sexo === id} className={body.sexo === id ? 'on' : ''} onClick={() => setBody({ ...body, sexo: id })}>
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="settings-row">
                <div className="settings-label">
                  <span className="settings-ico">
                    <Icon name="trofeo" size={18} />
                  </span>
                  <div>
                    <b>Objetivo</b>
                    <small>Cambia tus calorías, tu proteína y la guía de comidas.</small>
                  </div>
                </div>
                <div className="settings-fields">
                  <div className="goal-pick" role="radiogroup" aria-label="Objetivo">
                    {Object.entries(GOALS).map(([id, g]) => (
                      <button key={id} type="button" role="radio" aria-checked={body.objetivo === id} className={body.objetivo === id ? 'on' : ''} onClick={() => setBody({ ...body, objetivo: id })}>
                        {g.label}
                      </button>
                    ))}
                  </div>
                  <small className="goal-hint">{GOALS[body.objetivo]?.hint}</small>
                </div>
              </div>

              <div className="settings-row">
                <div className="settings-label">
                  <span className="settings-ico">
                    <Icon name="hoy" size={18} />
                  </span>
                  <div>
                    <b>Metas del día</b>
                    <small>Lo que cuenta en tu misión de Hoy.</small>
                  </div>
                </div>
                <div className="settings-fields three">
                  <label>
                    Agua
                    <span className="unit-field">
                      <input inputMode="numeric" value={goals.aguaObj} onChange={(e) => setGoals({ ...goals, aguaObj: e.target.value })} />
                      <i>vasos</i>
                    </span>
                  </label>
                  <label>
                    Pasos
                    <input inputMode="numeric" value={goals.pasosObj} onChange={(e) => setGoals({ ...goals, pasosObj: e.target.value })} />
                  </label>
                  <label>
                    Sueño
                    <span className="unit-field">
                      <input inputMode="decimal" value={goals.suenoObj} onChange={(e) => setGoals({ ...goals, suenoObj: e.target.value })} />
                      <i>h</i>
                    </span>
                  </label>
                </div>
              </div>

              <button className="btn primary settings-save-bottom" type="submit">
                Guardar cambios
              </button>
            </form>

            <section className="card settings-card">
              <h2>Preferencias</h2>
              <div className="pref-row pref-habits">
                <span className="settings-ico">
                  <Icon name="escudo" size={18} />
                </span>
                <div className="grow">
                  <b>Qué cuenta en tu día</b>
                  <small>Quita lo que no quieras apuntar: desaparece de la misión de Hoy y de los avisos.</small>
                  <div className="habit-switches">
                    {[
                      ['agua', 'Agua'],
                      ['sueno', 'Sueño'],
                      ['pasos', 'Pasos'],
                      ['peso', 'Pesarte'],
                      ['creatina', 'Creatina'],
                      ['comida', 'Comida']
                    ].map(([k, label]) => (
                      <label key={k} className="habit-switch">
                        <span>{label}</span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={settings[k] !== false}
                          className={`switch ${settings[k] !== false ? 'on' : ''}`}
                          onClick={() => updateSettings({ [k]: settings[k] === false })}
                          aria-label={`${label} en la misión del día`}
                        >
                          <i />
                        </button>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div className="pref-row">
                <span className="settings-ico">
                  <Icon name="brujula" size={18} />
                </span>
                <div className="grow">
                  <b>Guía de la app</b>
                  <small>Vuelve a ver el recorrido por la app, paso a paso.</small>
                </div>
                <button
                  type="button"
                  className="btn small-btn"
                  onClick={() => {
                    updateSettings({ tourDone: false });
                    window.location.hash = 'hoy';
                  }}
                >
                  Ver guía
                </button>
              </div>
              <div className="pref-row">
                <span className="settings-ico">
                  <Icon name="luna" size={18} />
                </span>
                <div className="grow">
                  <b className="pref-title">Tema</b>
                  <small>Oscuro siempre, claro para leer bien al sol (piscina, pista) o automático según tu móvil.</small>
                  <div className="seg-row compact theme-seg" role="radiogroup" aria-label="Tema">
                    {[
                      ['oscuro', 'Oscuro'],
                      ['claro', 'Claro'],
                      ['auto', 'Automático']
                    ].map(([k, n]) => (
                      <button key={k} type="button" role="radio" aria-checked={(settings.tema || 'oscuro') === k} className={(settings.tema || 'oscuro') === k ? 'on' : ''} onClick={() => updateSettings({ tema: k })}>
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="pref-row">
                <span className="settings-ico">
                  <Icon name="info" size={18} />
                </span>
                <div className="grow">
                  <b className="pref-title">
                    Avisos
                    {settings.avisos && pushState === 'ok' && <span className="status-chip ok">Activos</span>}
                  </b>
                  <small>Llegan aunque no abras la app: por la mañana (entre las 9 y las 10) lo que te toca entrenar, por la tarde (entre las 17 y las 18) lo que te falte y a partir de las 20:00 si te queda alguna sesión sin apuntar. Siempre en hora de España, también en verano. Mientras la usas, también según la hora.</small>
                  {settings.avisos && (
                    <label className="habit-switch avisos-morning">
                      <span>Aviso de la mañana con el entreno del día</span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={settings.avisoManana !== false}
                        className={`switch ${settings.avisoManana !== false ? 'on' : ''}`}
                        onClick={() => updateSettings({ avisoManana: settings.avisoManana === false })}
                        aria-label="Aviso de la mañana"
                      >
                        <i />
                      </button>
                    </label>
                  )}
                  {settings.avisos && (
                    <label className="habit-switch avisos-morning">
                      <span>Aviso a las 20:00 si te queda una sesión</span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={settings.avisoNoche !== false}
                        className={`switch ${settings.avisoNoche !== false ? 'on' : ''}`}
                        onClick={() => updateSettings({ avisoNoche: settings.avisoNoche === false })}
                        aria-label="Aviso de la noche"
                      >
                        <i />
                      </button>
                    </label>
                  )}
                  {!notifSupported && <p className="note">Este navegador no permite notificaciones. En iPhone, instala la app primero.</p>}
                  {settings.avisos && pushState && pushState !== 'ok' && (
                    <p className="note small">
                      {pushState === 'login'
                        ? 'Para recibirlos con la app cerrada, entra con tu cuenta y vuelve a activarlos.'
                        : pushState === 'sw'
                          ? 'Con la app cerrada solo funcionan en la versión publicada.'
                          : 'El servidor aún no tiene configuradas las notificaciones push (mira el README).'}
                    </p>
                  )}
                  {/* La prueba solo hace falta una vez: después de enviarla, el botón desaparece */}
                  {settings.avisos && pushState === 'ok' && !settings.pushTested && (
                    <button
                      type="button"
                      className="btn small-btn"
                      onClick={() =>
                        testPush()
                          .then(() => {
                            updateSettings({ pushTested: true });
                            notify('Aviso de prueba enviado: mira tu móvil');
                          })
                          .catch((e) => notify(e.message))
                      }
                    >
                      Enviar un aviso de prueba
                    </button>
                  )}
                </div>
                <button type="button" role="switch" aria-checked={!!settings.avisos} className={`switch ${settings.avisos ? 'on' : ''}`} onClick={toggleAvisos} aria-label="Avisos en el móvil">
                  <i />
                </button>
              </div>
            </section>
          </div>
        )}

        {tab === 'datos' && (
          <div className="grid-2">
            <AccountCard />

            <section className="card install-card">
              <h2>Instalar en el móvil</h2>
              {inst.installed ? (
                <p className="advice tone-ok">Ya estás usando Kynetia como app instalada.</p>
              ) : inst.available ? (
                <>
                  <p className="mute small">Se abre a pantalla completa, con su icono, y funciona sin conexión en el gimnasio.</p>
                  <button type="button" className="btn primary" onClick={onInstall}>
                    Instalar Kynetia
                  </button>
                </>
              ) : inst.ios ? (
                <ol className="steps">
                  <li>Ábrela en Safari.</li>
                  <li>Pulsa el botón Compartir (el cuadrado con la flecha).</li>
                  <li>Elige «Añadir a pantalla de inicio».</li>
                </ol>
              ) : (
                <p className="mute small">
                  Cuando esté publicada (con <code>npm run build</code> o en Vercel), el navegador te dejará instalarla desde aquí o desde su menú: «Instalar aplicación» o «Añadir a pantalla de inicio».
                </p>
              )}
            </section>

            <section className="card download-card span-2">
              <h2>Descargar mis datos</h2>
              <p className="mute small">Tus datos ya están guardados en tu cuenta. Aquí puedes llevártelos para guardarlos, enseñarlos o pasarlos a otra app.</p>
              <div className="download-grid">
                <button type="button" className="download-opt" onClick={() => { downloadExcel(state); notify('Excel descargado'); }}>
                  <span className="download-ico"><Icon name="calendario" size={26} /></span>
                  <b>Excel</b>
                  <small>Una hoja por tipo de dato: entrenos, carreras, comida, peso y medidas.</small>
                  <span className="download-go">Descargar .xlsx →</span>
                </button>
                <a className="download-opt" href="#informe">
                  <span className="download-ico"><Icon name="progreso" size={26} /></span>
                  <b>Informe PDF</b>
                  <small>El resumen de cada mes con gráficas, listo para imprimir o guardar.</small>
                  <span className="download-go">Abrir informe →</span>
                </a>
                <button type="button" className="download-opt" onClick={onExport}>
                  <span className="download-ico"><Icon name="escudo" size={26} /></span>
                  <b>Copia completa</b>
                  <small>Todo en un archivo para restaurarlo cuando quieras. {settings.lastBackup ? `Última: ${formatShort(settings.lastBackup)}.` : ''}</small>
                  <span className="download-go">Descargar .json · {nf(storageSize() / 1024)} KB →</span>
                </button>
              </div>
            </section>

            <section className="card span-2">
              <h2>Traer tus datos</h2>
              <p className="mute small">Si venías apuntando en otra app, pásalo aquí y empieza con todo tu historial: marcas, gráficas y 1RM desde el primer día. Nunca se borra nada de lo que ya tienes.</p>
              <div className="download-grid">
                <label className="download-opt import-opt">
                  <span className="download-ico"><Icon name="pesa" size={26} /></span>
                  <b>Hevy</b>
                  <small>Tus entrenos de gimnasio con todas sus series. Los ejercicios se pasan a sus nombres en español y no se repite lo que ya tengas.</small>
                  <span className="download-go">Elegir archivo .csv →</span>
                  <input type="file" accept=".csv,text/csv" onChange={onHevy} hidden />
                </label>
                <label className="download-opt import-opt">
                  <span className="download-ico"><Icon name="ruta" size={26} /></span>
                  <b>Strava, Garmin o tu reloj</b>
                  <small>Carreras y salidas en bici en archivos GPX: fecha, distancia, tiempo y desnivel. Puedes elegir varios a la vez.</small>
                  <span className="download-go">Elegir archivos .gpx →</span>
                  <input type="file" accept=".gpx,application/gpx+xml" multiple onChange={onGpx} hidden />
                </label>
                <label className="download-opt import-opt">
                  <span className="download-ico"><Icon name="escudo" size={26} /></span>
                  <b>Copia de Kynetia</b>
                  <small>Restaura una copia completa que descargaste antes (sustituye los datos actuales por los de la copia).</small>
                  <span className="download-go">Elegir copia .json →</span>
                  <input type="file" accept="application/json,.json" onChange={onImport} hidden />
                </label>
              </div>
              <details className="import-help">
                <summary>Cómo sacar los archivos</summary>
                <ul>
                  <li>
                    <b>Hevy:</b> en la app, Perfil → Ajustes (rueda dentada) → Exportar e importar datos → Exportar datos → «Exportar entrenamientos». Guarda el archivo .csv en Archivos y elígelo aquí.
                  </li>
                  <li>
                    <b>Strava:</b> solo desde la web (strava.com, no desde la app): abre la actividad → menú de los tres puntos → «Exportar GPX». Se hace actividad por actividad; la descarga de toda la cuenta trae muchas sesiones en otro formato (.fit) que aún no se puede leer.
                  </li>
                  <li>
                    <b>Garmin Connect:</b> abre la actividad → rueda dentada → Exportar a GPX.
                  </li>
                </ul>
              </details>
            </section>

            <section className="card span-2 about-card">
              <div className="about-head">
                <Logo size={56} />
                <div>
                  <h2 className="no-margin">Kynetia</h2>
                  <p className="about-tagline">Entrena. Registra. Evoluciona.</p>
                </div>
                <span className="chip gold about-version">v{pkg.version}</span>
              </div>
              <p className="about-text">
                Kynetia reúne tu entrenamiento, tu alimentación y tu evolución en un solo lugar: un plan por semanas hacia tu objetivo, rutinas de gimnasio, carrera, ciclismo, natación, HYROX y otros deportes, con el seguimiento de tu cuerpo y tu metabolismo.
              </p>
              <p className="mute about-text">Funciona en el móvil como una app, también sin conexión, y mantiene tus datos sincronizados en todos tus dispositivos.</p>
              <div className="about-grid">
                <div>
                  <small>Disponible en</small>
                  <b>Móvil, tablet y ordenador</b>
                </div>
                <div>
                  <small>Última actualización</small>
                  <b>Diciembre de 2026</b>
                </div>
                <div>
                  <small>Privacidad</small>
                  <b>Tus datos son solo tuyos</b>
                </div>
                <div>
                  <small>Legal</small>
                  <b>
                    <a href="#privacidad">Privacidad y aviso legal</a>
                  </b>
                </div>
              </div>
              <p className="mute small about-copy">© 2026 Kynetia. Todos los derechos reservados.</p>
            </section>

          </div>
        )}
      </div>
    </div>
  );
}

/* Foto de perfil: al tocar el círculo, elegir una nueva o eliminar la actual */
function PhotoMenu({ fileRef, onPhoto, hasPhoto, onRemove }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !box.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);
  const pick = () => {
    setOpen(false);
    fileRef.current?.click();
  };
  const toggle = () => (hasPhoto ? setOpen((o) => !o) : pick());
  return (
    <div className="profile-avatar" ref={box}>
      <button type="button" className="avatar-btn" aria-label={hasPhoto ? 'Opciones de la foto' : 'Añadir foto'} aria-haspopup={hasPhoto ? 'menu' : undefined} aria-expanded={hasPhoto ? open : undefined} onClick={toggle}>
        <Avatar size={112} className="avatar-lg" />
        <span className="photo-btn" aria-hidden="true">
          <Icon name="camara" size={18} />
        </span>
      </button>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPhoto} />
      {open && (
        <div className="photo-menu" role="menu">
          <button type="button" role="menuitem" onClick={pick}>
            <Icon name="camara" size={16} /> Cambiar foto
          </button>
          <button
            type="button"
            role="menuitem"
            className="danger"
            onClick={() => {
              setOpen(false);
              onRemove();
            }}
          >
            <Icon name="papelera" size={16} /> Eliminar foto
          </button>
        </div>
      )}
    </div>
  );
}
