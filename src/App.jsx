import Header from './components/Header.jsx';
import Inicio from './pages/Inicio.jsx';
import Perfil from './pages/Perfil.jsx';
import Hoy from './pages/Hoy.jsx';
import Plan from './pages/Plan.jsx';
import Entreno from './pages/Entreno.jsx';
import Ejercicios from './pages/Ejercicios.jsx';
import Comida from './pages/Comida.jsx';
import Metabolismo from './pages/Metabolismo.jsx';
import Progreso from './pages/Progreso.jsx';
import Proximamente from './pages/Proximamente.jsx';
import PageHeader from './components/PageHeader.jsx';
import Footer from './components/Footer.jsx';
import { SECTIONS } from './data/sections.js';
import { useHashRoute } from './hooks/useHashRoute.js';

const IDS = SECTIONS.map((s) => s.id);

/* Páginas ya construidas. El resto muestra «en construcción». */
const PAGES = {
  inicio: <Inicio />,
  hoy: <Hoy />,
  entreno: <Entreno />,
  ejercicios: <Ejercicios />,
  comida: <Comida />,
  metabolismo: <Metabolismo />,
  progreso: <Progreso />,
  plan: <Plan />,
  perfil: <Perfil />
};

export default function App() {
  const route = useHashRoute(IDS, 'inicio');
  const section = SECTIONS.find((s) => s.id === route);

  return (
    <>
      <Header route={route} />
      <main id="main" className="main" key={route}>
        {route !== 'inicio' && PAGES[route] && <PageHeader section={section} />}
        {PAGES[route] ? PAGES[route] : <Proximamente section={section} />}
      </main>
      {route !== 'inicio' && <Footer />}
    </>
  );
}
