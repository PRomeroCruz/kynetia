import { useEffect, useRef, useState } from 'react';
import { mmss } from '../lib/training.js';

/* Pitido corto con Web Audio (sin archivos de sonido) */
function beep(ctx) {
  if (!ctx) return;
  [0, 0.18, 0.36].forEach((t, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = i === 2 ? 1046 : 880;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + t);
    gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.15);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + t);
    osc.stop(ctx.currentTime + t + 0.16);
  });
}

/**
 * Barra de descanso entre series.
 * `rest` = { end, total, name } o null.
 */
export default function RestTimer({ rest, setRest }) {
  const [now, setNow] = useState(Date.now());
  const audio = useRef(null);

  // El navegador solo deja crear el audio tras un toque del usuario: se crea al empezar el descanso
  useEffect(() => {
    if (!rest) return;
    try {
      audio.current ??= new (window.AudioContext || window.webkitAudioContext)();
      audio.current.resume?.();
    } catch {
      audio.current = null;
    }
  }, [rest]);

  useEffect(() => {
    if (!rest) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [rest]);

  const left = rest ? (rest.end - now) / 1000 : 0;

  useEffect(() => {
    if (rest && left <= 0) {
      beep(audio.current);
      navigator.vibrate?.([220, 120, 220]); // vibra en el móvil
      setRest(null);
    }
  }, [rest, left, setRest]);

  return (
    <div className={`rest ${rest && left > 0 ? 'on' : ''}`} role="timer" aria-live="off">
      <div className="grow">
        <small>{rest?.name || 'Descanso'}</small>
        <b>{mmss(left)}</b>
      </div>
      <button type="button" onClick={() => setRest((r) => r && { ...r, end: r.end - 15000 })} aria-label="Quitar 15 segundos">
        −15
      </button>
      <button type="button" onClick={() => setRest((r) => r && { ...r, end: r.end + 15000, total: r.total + 15 })} aria-label="Añadir 15 segundos">
        +15
      </button>
      <button type="button" onClick={() => setRest(null)}>
        Saltar
      </button>
      <i className="rest-bar" style={{ width: rest ? `${100 - (left / rest.total) * 100}%` : 0 }} />
    </div>
  );
}
