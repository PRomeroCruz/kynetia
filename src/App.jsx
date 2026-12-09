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
import { FriendWatcher, PullToRefresh, UploadWatcher } from './components/LiveExtras.jsx';
const CommandPalette = lazy(() => import('./components/CommandPalette.jsx'));
const Welcome = lazy(() => import('./components/Welcome.jsx'));
const Tour = lazy(() => import('./components/Tour.jsx'));
const hasAnyData = (s) => s.workouts.length + s.runs.length + s.body.length + Object.keys(s.food).length + Object.keys(s.habits).length > 0;

/* Cada sección se descarga solo cuando se abre (la primera carga es más rápida) */
const LOADERS = {
  acceso: () => import('./pages/Acceso.jsx'),
  admin: () => import('./pages/Admin.jsx'),
  informe: () => import('./pages/Informe.jsx'),
  privacidad: () => import('./pages/Privacidad.jsx'),
  hoy: () => import('./pages/Hoy.jsx'),
  entreno: () => import('./pages/Entreno.jsx'),
  ejercicios: () => import('./pages/Ejercicios.jsx'),
  comida: () => import('./pages/Comida.jsx'),
  progreso: () => import('./pages/Progreso.jsx'),
  amigos: () => import('./pages/Amigos.jsx'),
  metabolismo: () => import('./pages/Metabolismo.jsx'),
  plan: () => import('./pages/Plan.jsx'),
  perfil: () => import('./pages/Perfil.jsx')
};
const PAGES = Object.fromEntries(Object.entries(LOADERS).map(([k, load]) => [k, lazy(load)]));

// Quien no ha entrado nunca en este dispositivo verá primero el acceso: se descarga ya
try {
  if (!JSON.parse(localStorage.getItem('kynetia-sync'))?.user) LOADERS.acceso();
} catch {
  LOADERS.acceso();
}

/* Sin cobertura en el gimnasio: con conexión, a los pocos segundos se descargan por detrás todas
   las secciones (y quedan guardadas por el service worker), así se pueden abrir sin red */
let warmed = false;
function warmUp() {
  if (warmed || !navigator.onLine) return;
  warmed = true;
  const all = [...Object.values(LOADERS), () => import('./components/CommandPalette.jsx'), () => import('./components/Welcome.jsx')];
  all.reduce((p, load) => p.then(() => load().catch(() => {})), Promise.resolve());
}

export default function App() {
  const route = useHashRoute(IDS, 'hoy');
  const section = SECTIONS.find((s) => s.id === (route === 'inicio' ? 'hoy' : route));
  const [palette, setPalette] = useState(false);
  const [nonce, setNonce] = useState(0);
  const Page = PAGES[route] || PAGES.hoy;
  const { state } = useStore();
  const { user, server } = useAccount();
  const online = useOnline();

  // Con sesión y conexión, deja todas las secciones listas para usarlas sin red
  useEffect(() => {
    if (!user || !online) return undefined;
    const id = setTimeout(warmUp, 4000);
    return () => clearTimeout(id);
  }, [user, online]);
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
      <div className="splash" role="status" aria-label="Cargando Kynetia">
        <Logo size={64} />
      </div>
    );
  }

  // Sin sesión no se entra: solo la pantalla de acceso (y la página de privacidad)
  if (!user) {
    return (
      <main id="main" className="main auth-main">
        <Suspense fallback={<div className="page-loading" role="status" aria-label="Cargando" />}>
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
          <Suspense fallback={<div className="page-loading" role="status" aria-label="Cargando" />}>
            <PAGES.acceso />
          </Suspense>
        ) : (
          <>
            {route !== 'privacidad' && <PageHeader section={section} />}
            <Suspense fallback={<div className="page-loading" role="status" aria-label="Cargando" />}>
              <Page />
            </Suspense>
          </>
        )}
      </main>
      {route !== 'acceso' && <Footer />}
      <RestTimer />
      <ConflictDialog />
      <FriendWatcher />
      <UploadWatcher />
      <PullToRefresh />
      <Suspense fallback={null}>
        {!state.settings.onboarded && route !== 'acceso' && !hasAnyData(state) && <Welcome route={route} />}
        {palette && <CommandPalette open onClose={() => setPalette(false)} />}
        {state.settings.onboarded && !state.settings.tourDone && <Tour route={route} />}
      </Suspense>
      {!online && (
        <div className="offline-pill" role="status">
          Sin conexión · todo se sigue guardando
        </div>
      )}
    </>
  );
}
