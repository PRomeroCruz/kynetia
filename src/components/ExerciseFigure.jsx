import { useEffect, useRef } from 'react';
import { PAT, figSVG } from '../lib/figure.js';
import { exInfo } from '../lib/training.js';

/* Fase de la animación que mejor representa el ejercicio en una imagen fija */
const stillPhase = (pattern) => (PAT[pattern]?.seq ? 0.4 : 0.5);

/**
 * Figura de un ejercicio. Con `animated` se mueve en bucle;
 * sin él, muestra la posición clave del movimiento.
 */
export default function ExerciseFigure({ name, animated = false, playing = true, className = '' }) {
  const ref = useRef(null);
  const info = exInfo(name);
  const pattern = info.pattern || 'plank';

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!animated || !playing) {
      el.innerHTML = figSVG(pattern, stillPhase(pattern), info.equip);
      return undefined;
    }
    const period = PAT[pattern]?.seq ? 5200 : 2600;
    const t0 = performance.now();
    let raf = 0;
    const loop = (now) => {
      el.innerHTML = figSVG(pattern, ((now - t0) % period) / period, info.equip);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [pattern, info.equip, animated, playing]);

  return <div ref={ref} className={`figure ${info.custom ? 'custom' : ''} ${className}`} aria-hidden="true" />;
}
