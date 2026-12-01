import { useEffect, useRef, useState } from 'react';
import Avatar from '../components/Avatar.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { resizeAvatar } from '../lib/image.js';
import { today } from '../lib/dates.js';

export default function Perfil() {
  const { state, updateSettings, importData, resetData, notify } = useStore();
  const { settings } = state;
  const [form, setForm] = useState({ nombre: settings.nombre, bio: settings.bio });
  const [goals, setGoals] = useState({ aguaObj: settings.aguaObj, pasosObj: settings.pasosObj, suenoObj: settings.suenoObj });
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef(null);

  // Si los datos cambian desde fuera (por ejemplo, al restaurar una copia), actualiza el formulario
  useEffect(() => {
    setForm({ nombre: settings.nombre, bio: settings.bio });
  }, [settings.nombre, settings.bio]);

  const stats = [
    { label: 'sesiones', value: state.workouts.length },
    { label: 'km corridos', value: state.runs.reduce((a, r) => a + (r.km || 0), 0).toLocaleString('es-ES') },
    { label: 'días apuntados', value: Object.keys(state.habits).length },
    { label: 'pesajes', value: state.body.filter((b) => b.peso != null).length }
  ];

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
    notify('Perfil guardado');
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

  function onReset() {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    resetData();
    setConfirmReset(false);
    notify('Datos borrados');
  }

  return (
    <div className="page">
      <section className="card profile">
        <div className="profile-head">
          <Avatar size={104} className="avatar-lg" />
          <div className="grow">
            <p className="eyebrow">Perfil</p>
            <h1 className="profile-name">{settings.nombre}</h1>
            <p className="mute">{settings.bio || 'Entrena. Registra. Evoluciona.'}</p>
            <div className="row">
              <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
                Cambiar foto
              </button>
              {settings.avatar && (
                <button type="button" className="btn ghost" onClick={() => updateSettings({ avatar: null })}>
                  Quitar foto
                </button>
              )}
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={onPhoto} />
            </div>
          </div>
        </div>
        <div className="stats">
          {stats.map((s) => (
            <div key={s.label}>
              <span className="stat-num">{s.value}</span>
              <small>{s.label}</small>
            </div>
          ))}
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <h2>Tus datos</h2>
          <form className="form" onSubmit={onSave}>
            <label>
              Nombre
              <input
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                autoComplete="given-name"
                maxLength={40}
              />
            </label>
            <label>
              Frase de perfil
              <input
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Entrena. Registra. Evoluciona."
                maxLength={80}
              />
            </label>
            <button className="btn primary" type="submit">
              Guardar
            </button>
          </form>
        </section>

        <section className="card">
          <h2>Objetivos diarios</h2>
          <form className="form" onSubmit={onSaveGoals}>
            <div className="form-3">
              <label>
                Vasos de agua
                <input inputMode="numeric" value={goals.aguaObj} onChange={(e) => setGoals({ ...goals, aguaObj: e.target.value })} />
              </label>
              <label>
                Pasos
                <input inputMode="numeric" value={goals.pasosObj} onChange={(e) => setGoals({ ...goals, pasosObj: e.target.value })} />
              </label>
              <label>
                Horas de sueño
                <input inputMode="decimal" value={goals.suenoObj} onChange={(e) => setGoals({ ...goals, suenoObj: e.target.value })} />
              </label>
            </div>
            <button className="btn primary" type="submit">
              Guardar objetivos
            </button>
          </form>
        </section>

        <section className="card">
          <h2>Copia de seguridad</h2>
          <p className="mute small">
            Tus datos se guardan en este navegador. Descarga una copia de vez en cuando para no perderlos o para
            pasarlos a otro dispositivo.
          </p>
          <div className="row">
            <button type="button" className="btn primary" onClick={onExport}>
              Descargar copia
            </button>
            <label className="btn file-btn">
              Restaurar copia
              <input type="file" accept="application/json,.json" onChange={onImport} />
            </label>
          </div>
          <hr />
          <button type="button" className={`btn ${confirmReset ? 'danger' : 'ghost'}`} onClick={onReset}>
            {confirmReset ? '¿Seguro? Pulsa otra vez para borrar todo' : 'Borrar todos los datos'}
          </button>
        </section>
      </div>
    </div>
  );
}
