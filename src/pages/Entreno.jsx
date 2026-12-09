import { Suspense, lazy, useEffect, useState } from 'react';
import GymTab from './entreno/GymTab.jsx';

// El gimnasio va en la primera carga; el resto de pestañas y el asistente se descargan al abrirlos
const RunTab = lazy(() => import('./entreno/RunTab.jsx'));
const HyroxTab = lazy(() => import('./entreno/HyroxTab.jsx'));
const SwimTab = lazy(() => import('./entreno/SwimTab.jsx'));
const BikeTab = lazy(() => import('./entreno/BikeTab.jsx'));
const OtherTab = lazy(() => import('./entreno/OtherTab.jsx'));
const TrainAssistant = lazy(() => import('./entreno/TrainAssistant.jsx'));
const Ejercicios = lazy(() => import('./Ejercicios.jsx'));
const Loading = () => <div className="page-loading" role="status" aria-label="Cargando" />;
import { useStore } from '../store/StoreContext.jsx';
import { sportsOf } from '../lib/plan.js';

const TABS = [
  ['gym', 'Gimnasio', (s, st) => s.includes('gym') || st.workouts.length],
  ['run', 'Carrera', (s, st) => s.includes('run') || s.includes('hyrox') || st.runs.length],
  ['bike', 'Ciclismo', (s, st) => s.includes('bike') || (st.rides || []).length],
  ['swim', 'Natación', (s, st) => s.includes('swim') || (st.swims || []).length],
  ['hyrox', 'Hyrox', (s, st) => s.includes('hyrox') || st.hyroxTests.length || st.hyroxSims.length],
  ['otros', 'Otros deportes', () => true],
  ['ejercicios', 'Ejercicios', (s) => s.includes('gym')]
];

/* Solo salen las pestañas de lo que entrenas (más las que ya tienen datos) */
export default function Entreno() {
  const { state } = useStore();
  const sports = sportsOf(state);
  const tabs = TABS.filter(([, , show]) => show(sports, state));
  const [tab, setTab] = useState(() => sessionStorage.getItem('kynetia-tab') || tabs[0]?.[0] || 'gym');
  useEffect(() => {
    sessionStorage.removeItem('kynetia-tab');
  }, []);
  const current = tabs.some(([id]) => id === tab) ? tab : tab === 'gym' || tab === 'ejercicios' ? tab : tabs[0]?.[0];

  return (
    <div className="page">
      <Suspense fallback={null}>
        <TrainAssistant onStarted={() => setTab('gym')} />
      </Suspense>
      <div className="tabs" role="tablist" aria-label="Tipo de entreno">
        {tabs.map(([id, label]) => (
          <button key={id} role="tab" type="button" aria-selected={current === id} className={current === id ? 'on' : ''} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {current === 'gym' && <GymTab />}
      <Suspense fallback={<Loading />}>
        {current === 'run' && <RunTab />}
        {current === 'bike' && <BikeTab />}
        {current === 'hyrox' && <HyroxTab />}
        {current === 'swim' && <SwimTab />}
        {current === 'otros' && <OtherTab />}
        {current === 'ejercicios' && <Ejercicios embedded />}
      </Suspense>
    </div>
  );
}
