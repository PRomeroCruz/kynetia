import Header from './components/Header.jsx';
import Inicio from './pages/Inicio.jsx';
import Perfil from './pages/Perfil.jsx';
import Proximamente from './pages/Proximamente.jsx';
import { SECTIONS } from './data/sections.js';
import { useHashRoute } from './hooks/useHashRoute.js';

const IDS = SECTIONS.map((s) => s.id);

export default function App() {
  const route = useHashRoute(IDS, 'inicio');
  const section = SECTIONS.find((s) => s.id === route);

  return (
    <>
      <Header route={route} />
      <main id="main" className="main">
        {route === 'inicio' && <Inicio />}
        {route === 'perfil' && <Perfil />}
        {!['inicio', 'perfil'].includes(route) && <Proximamente section={section} />}
      </main>
    </>
  );
}
