import { useEffect, useState } from 'react';
import { pushSupport, subscribePush } from '../../lib/push.js';
import Icon from '../../components/Icon.jsx';
import { useStore } from '../../store/StoreContext.jsx';

/* Propone activar el aviso de fin de descanso (llega con el móvil bloqueado) */
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
const KEY = 'kynetia-pushhint';

export default function PushHint() {
  const { notify } = useStore();
  const [mode, setMode] = useState(null); // null | 'ask' | 'install'
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (localStorage.getItem(KEY) === 'off') return;
    if (isIOS() && !standalone()) {
      setMode('install');
      return;
    }
    if (typeof Notification === 'undefined') return;
    pushSupport().then(async (s) => {
      if (!s.ok) return;
      const sub = await s.reg.pushManager.getSubscription();
      if (!sub || Notification.permission !== 'granted') setMode('ask');
    });
  }, []);

  if (!mode) return null;
  const hide = () => {
    localStorage.setItem(KEY, 'off');
    setMode(null);
  };

  async function enable() {
    setBusy(true);
    try {
      const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
      if (perm !== 'granted') return notify('Sin permiso: actívalo en los ajustes del móvil');
      const r = await subscribePush();
      if (r.ok) {
        notify('Listo: te avisaré al acabar cada descanso');
        setMode(null);
      } else notify('No se han podido activar los avisos en este dispositivo');
    } catch {
      notify('No se han podido activar los avisos en este dispositivo');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="push-hint">
      <span className="push-hint-ico" aria-hidden="true">
        <Icon name="cronometro" size={20} />
      </span>
      <div className="grow">
        {mode === 'install' ? (
          <>
            <b>¿Quieres que te avise al acabar el descanso con el móvil bloqueado?</b>
            <small>En iPhone: botón Compartir → «Añadir a pantalla de inicio», abre Kynetia desde ese icono y vuelve aquí.</small>
          </>
        ) : (
          <>
            <b>Aviso al acabar el descanso</b>
            <small>Te suena y vibra aunque tengas el móvil bloqueado o estés en otra app.</small>
          </>
        )}
      </div>
      {mode === 'ask' && (
        <button type="button" className="btn small-btn primary" disabled={busy} onClick={enable}>
          Activar
        </button>
      )}
      <button type="button" className="icon-x" aria-label="No mostrar más" onClick={hide}>
        ×
      </button>
    </div>
  );
}
