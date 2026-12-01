import { useEffect, useState } from 'react';
import { mmss } from '../lib/training.js';

/* Cronómetro de la sesión: se actualiza cada segundo */
export default function Elapsed({ start }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  return <span className="elapsed">{mmss((now - start) / 1000)}</span>;
}
