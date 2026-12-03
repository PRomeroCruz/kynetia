import { useEffect, useRef, useState } from 'react';

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* Número que sube hasta su valor al aparecer (y cuando cambia) */
export default function CountUp({ value, format = (n) => Math.round(n).toLocaleString('es-ES'), duration = 900 }) {
  const [shown, setShown] = useState(reduced() ? value : 0);
  const from = useRef(0);

  useEffect(() => {
    if (reduced() || typeof requestAnimationFrame === 'undefined') {
      setShown(value);
      return undefined;
    }
    const start = performance.now();
    const a = from.current;
    let raf;
    const tick = (t) => {
      const k = Math.min(1, (t - start) / duration);
      const eased = 1 - (1 - k) ** 3;
      setShown(a + (value - a) * eased);
      if (k < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      from.current = value;
    };
  }, [value, duration]);

  // El valor final, invisible, reserva el ancho: al subir el número no se mueve lo de al lado (CLS)
  return (
    <span className="countup">
      <span className="countup-size" aria-hidden="true">
        {format(value)}
      </span>
      <span className="countup-val">{format(shown)}</span>
    </span>
  );
}
