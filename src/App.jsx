import { Suspense, lazy, useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import RestTimer from './components/RestTimer.jsx';
import LiveStrip from './components/LiveStrip.jsx';
import PageHeader from './components/PageHeader.jsx';
import Footer from './components/Footer.jsx';
import ConflictDialog from './components/ConflictDialog.jsx';
import { SECTIONS } from './data/sections.js';
import { useHashRoute } from './hooks/useHashRoute.js';
import { useOnline } from './hooks/useOnline.js';
import { useStore } from './store/StoreContext.jsx';
import { useAccount } from './store/AccountContext.jsx';
import Logo from './components/Logo.jsx';
import { applyTheme, watchSystemTheme } from './lib/theme.js';
import { notifyPending } from './lib/reminders.js';

const IDS = SECTIONS.map((s) => s.id);

/* El buscador (Ctrl K) y la bienvenida de usuarios nuevos se descargan solo si hacen falta */
const CommandPalette = lazy(() => import('./components/CommandPalette.jsx'));
const Welcome = lazy(() => import('./components/Welcome.jsx'));
const hasAnyData = (s) => s.workouts.length + s.runs.length + s.body.length + Object.keys(s.food).length + Object.keys(s.habits).length > 0;

/* Cada sección se descarga solo cuando se abre (la primera carga es más rápida) */
const PAGES = {
  acceso: lazy(() => import('./pages/Acceso.jsx')),
  admin: lazy(() => import('./pages/Admin.jsx')),
  informe: lazy(() => import('./pages/Informe.jsx')),
  privacidad: lazy(() => import('./pages/Privacidad.jsx')),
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
  const route = useHashRoute(IDS, 'hoy');
  const section = SECTIONS.find((s) => s.id === (route === 'inicio' ? 'hoy' : route));
  const [palette, setPalette] = useState(false);
  const [nonce, setNonce] = useState(0);
  const Page = PAGES[route] || PAGES.hoy;
  const { state } = useStore();
  const { user, server } = useAccount();
  const online = useOnline();
  const tema = state.settings.tema;

  // Tema claro / oscuro / del sistema
  useEffect(() => {
    applyTheme(tema);
    return watchSystemTheme(tema);
  }, [tema]);

  // Avisos: se revisan al abrir y cada 10 minutos
  useEffect(() => {
    notifyPending(state);
    const id = setInterval(() => notifyPending(state), 10 * 60 * 1000);
    return () => clearInterval(id);
  }, [state]);

  // Inicio ya no existe: todo empieza en Hoy. Ejercicios y Metabolismo viven dentro de Entreno y Progreso
  useEffect(() => {
    if (route === 'inicio') window.location.replace('#hoy');
    if (route === 'ejercicios') {
      sessionStorage.setItem('kynetia-tab', 'ejercicios');
      window.location.replace('#entreno');
    }
    if (route === 'metabolismo') {
      sessionStorage.setItem('kynetia-prog-tab', 'cuerpo');
      window.location.replace('#progreso');
    }
  }, [route]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && document.querySelector('.top')) {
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

  // Comprobando la sesión
  if (server === 'checking') {
    return (
      <div className="splash" aria-label="Cargando Kynetia">
        <Logo size={64} />
      </div>
    );
  }

  // Sin sesión no se entra: solo la pantalla de acceso (y la página de privacidad)
  if (!user) {
    return (
      <main id="main" className="main auth-main">
        <Suspense fallback={<div className="page-loading" aria-label="Cargando" />}>
          {route === 'privacidad' ? <PAGES.privacidad /> : <PAGES.acceso />}
        </Suspense>
        <ConflictDialog />
      </main>
    );
  }

  return (
    <>
      <Header route={route} onSearch={() => setPalette(true)} />
      <LiveStrip route={route} />
      <main id="main" className="main" key={`${route}-${nonce}`}>
        {route === 'acceso' ? (
          <Suspense fallback={<div className="page-loading" aria-label="Cargando" />}>
            <PAGES.acceso />
          </Suspense>
        ) : (
          <>
            {route !== 'privacidad' && <PageHeader section={section} />}
            <Suspense fallback={<div className="page-loading" aria-label="Cargando" />}>
              <Page />
            </Suspense>
          </>
        )}
      </main>
      {route !== 'acceso' && <Footer />}
      <RestTimer />
      <ConflictDialog />
      <Suspense fallback={null}>
        {!state.settings.onboarded && route !== 'acceso' && !hasAnyData(state) && <Welcome route={route} />}
        {palette && <CommandPalette open onClose={() => setPalette(false)} />}
      </Suspense>
      {!online && (
        <div className="offline-pill" role="status">
          Sin conexión · todo se sigue guardando
        </div>
      )}
    </>
  );
}
