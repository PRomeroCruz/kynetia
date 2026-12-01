import { Suspense, lazy, useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import Inicio from './pages/Inicio.jsx';
import PageHeader from './components/PageHeader.jsx';
import Footer from './components/Footer.jsx';
import CommandPalette from './components/CommandPalette.jsx';
import { SECTIONS } from './data/sections.js';
import { useHashRoute } from './hooks/useHashRoute.js';

const IDS = SECTIONS.map((s) => s.id);

/* Cada sección se descarga solo cuando se abre (la primera carga es más rápida) */
const PAGES = {
  hoy: lazy(() => import('./pages/Hoy.jsx')),
  entreno: lazy(() => import('./pages/Entreno.jsx')),
  ejercicios: lazy(() => import('./pages/Ejercicios.jsx')),
  comida: lazy(() => import('./pages/Comida.jsx')),
  progreso: lazy(() => import('./pages/Progreso.jsx')),
  metabolismo: lazy(() => import('./pages/Metabolismo.jsx')),
  plan: lazy(() => import('./pages/Plan.jsx')),
  perfil: lazy(() => import('./pages/Perfil.jsx'))
};

export default function App() {
  const route = useHashRoute(IDS, 'inicio');
  const section = SECTIONS.find((s) => s.id === route);
  const [palette, setPalette] = useState(false);
  const [nonce, setNonce] = useState(0);
  const Page = PAGES[route];

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((o) => !o);
      }
    };
    const onNav = () => setNonce((n) => n + 1);
    window.addEventListener('keydown', onKey);
    window.addEventListener('kynetia-nav', onNav);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('kynetia-nav', onNav);
    };
  }, []);

  return (
    <>
      <Header route={route} onSearch={() => setPalette(true)} />
      <main id="main" className="main" key={`${route}-${nonce}`}>
        {route === 'inicio' ? (
          <Inicio />
        ) : (
          <>
            <PageHeader section={section} />
            <Suspense fallback={<div className="page-loading" aria-label="Cargando" />}>
              <Page />
            </Suspense>
          </>
        )}
      </main>
      {route !== 'inicio' && <Footer />}
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
    </>
  );
}
