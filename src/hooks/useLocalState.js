import { useEffect, useState } from 'react';

/* useState que además se guarda en localStorage (para la sesión en curso) */
export function useLocalState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    try {
      if (value == null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* sin almacenamiento: se queda en memoria */
    }
  }, [key, value]);

  return [value, setValue];
}
