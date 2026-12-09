import { useEffect, useState } from 'react';
import { mmss } from '../lib/training.js';
import { useWorkout } from '../store/WorkoutContext.jsx';
import { useStore } from '../store/StoreContext.jsx';

/* =========================================================
   Descanso entre series
   El descanso se guarda con su hora de fin dentro de la sesión:
   si cambias de app o el móvil recarga la página, al volver
   sigue en su sitio (o te dice que ya ha terminado).
   ========================================================= */

let ctx = null;
/* El navegador solo deja sonar audio tras un toque: se prepara al marcar la serie */
export function primeAudio() {
  // La primera vez que marcas una serie se piden los avisos del sistema (hace falta un toque),
  // para que el fin del descanso te avise también con la app en segundo plano
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default' && !localStorage.getItem('kynetia-rest-ask')) {
      localStorage.setItem('kynetia-rest-ask', '1');
      Notification.requestPermission().catch(() => {});
    }
  } catch {
    /* sin permisos */
  }
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    // Un sonido mudo desbloquea el audio en iPhone
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.01);
  } catch {
    ctx = null;
  }
}

/* Tres pitidos cortos con Web Audio (sin archivos de sonido) */
function beep() {
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') ctx.resume();
    [0, 0.2, 0.4].forEach((t, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = i === 2 ? 1175 : 880;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      gain.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.17);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + t);
      osc.stop(ctx.currentTime + t + 0.18);
    });
  } catch {
    /* sin audio */
  }
}

async function localAlarm(next) {
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const reg = await navigator.serviceWorker?.getRegistration();
    await reg?.showNotification('Descanso terminado', {
      body: next ? `Siguiente: ${next}` : '¡A por la siguiente serie!',
      tag: 'kynetia-rest',
      icon: '/kynetia-192.png',
      vibrate: [300, 120, 300],
      renotify: true,
      data: { url: '/#entreno' }
    });
  } catch {
    /* sin avisos */
  }
}

export default function RestTimer() {
  const { draft, setDraft, next, serverAlarm } = useWorkout();
  const { notify } = useStore();
  const rest = draft?.rest || null;
  const [now, setNow] = useState(Date.now());

  // Se recalcula con la hora real (no con un contador), así nunca se queda pillado
  useEffect(() => {
    if (!rest) return undefined;
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    window.addEventListener('pageshow', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
      window.removeEventListener('pageshow', tick);
    };
  }, [rest]);

  const left = rest ? Math.max(0, (rest.end - now) / 1000) : 0;

  // App en segundo plano (otra app, pantalla bloqueada…): un temporizador exacto para la hora de fin.
  // El intervalo de arriba el navegador lo frena en segundo plano; este se dispara a su hora.
  useEffect(() => {
    if (!rest || serverAlarm) return undefined;
    let id = 0;
    const arm = () => {
      clearTimeout(id);
      if (document.visibilityState === 'hidden' && rest.end > Date.now()) {
        id = setTimeout(() => {
          if (document.visibilityState === 'hidden') {
            localAlarm(next);
            navigator.vibrate?.([300, 120, 300]);
          }
        }, rest.end - Date.now());
      }
    };
    arm();
    document.addEventListener('visibilitychange', arm);
    return () => {
      clearTimeout(id);
      document.removeEventListener('visibilitychange', arm);
    };
  }, [rest, serverAlarm, next]);

  useEffect(() => {
    if (!rest || rest.end > now) return;
    const late = now - rest.end > 4000; // ha terminado mientras estabas en otra app
    if (document.visibilityState === 'visible') {
      if (!late) beep();
      navigator.vibrate?.([300, 120, 300]);
      notify(late ? 'El descanso terminó mientras estabas fuera. ¡A por la siguiente serie!' : '¡Descanso terminado! A por la siguiente serie');
    }
    setDraft((d) => (d && d.rest?.token === rest.token ? { ...d, rest: null } : d));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rest, now]);

  const change = (secs) =>
    setDraft((d) => {
      if (!d?.rest) return d;
      const end = d.rest.end + secs * 1000;
      // Token nuevo: el servidor cancela el aviso anterior y programa el nuevo
      return { ...d, rest: { ...d.rest, end, total: Math.max(d.rest.total + (secs > 0 ? secs : 0), 1), token: `${d.rest.token.split('~')[0]}~${end.toString(36)}` } };
    });

  const on = rest && left > 0;
  return (
    <div className={`rest ${on ? 'on' : ''}`} role="timer" aria-live="off">
      <div className="grow">
        <small>{next ? `Siguiente: ${next}` : rest?.name || 'Descanso'}</small>
        <b>{mmss(left)}</b>
      </div>
      <button type="button" onClick={() => change(-15)} aria-label="Quitar 15 segundos">
        −15
      </button>
      <button type="button" onClick={() => change(15)} aria-label="Añadir 15 segundos">
        +15
      </button>
      <button type="button" onClick={() => setDraft((d) => (d ? { ...d, rest: null } : d))}>
        Saltar
      </button>
      <i className="rest-bar" style={{ width: rest ? `${100 - (left / rest.total) * 100}%` : 0 }} />
    </div>
  );
}
