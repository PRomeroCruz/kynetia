import Header from './components/Header.jsx';
import Inicio from './pages/Inicio.jsx';
import Perfil from './pages/Perfil.jsx';
import Hoy from './pages/Hoy.jsx';
import Plan from './pages/Plan.jsx';
import Entreno from './pages/Entreno.jsx';
import Ejercicios from './pages/Ejercicios.jsx';
import Proximamente from './pages/Proximamente.jsx';
import { SECTIONS } from './data/sections.js';
import { useHashRoute } from './hooks/useHashRoute.js';

const IDS = SECTIONS.map((s) => s.id);

/* Páginas ya construidas. El resto muestra «en construcción». */
const PAGES = {
  inicio: <Inicio />,
  hoy: <Hoy />,
  entreno: <Entreno />,
  ejercicios: <Ejercicios />,
  plan: <Plan />,
  perfil: <Perfil />
};

export default function App() {
  const route = useHashRoute(IDS, 'inicio');
  const section = SECTIONS.find((s) => s.id === route);

  return (
    <>
      <Header route={route} />
      <main id="main" className="main">
        {PAGES[route] ? PAGES[route] : <Proximamente section={section} />}
      </main>
    </>
  );
}
