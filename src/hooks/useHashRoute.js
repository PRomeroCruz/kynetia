import { useEffect, useState } from 'react';

/**
 * Navegación sencilla con el hash de la URL (#inicio, #hoy…).
 * Funciona en cualquier hosting estático sin configurar el servidor.
 */
export function useHashRoute(validRoutes, fallback) {
  const read = () => {
    const hash = window.location.hash.slice(1);
    return validRoutes.includes(hash) ? hash : fallback;
  };

  const [route, setRoute] = useState(read);

  useEffect(() => {
    const onChange = () => {
      setRoute(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return route;
}
