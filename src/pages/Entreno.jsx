import { useEffect, useState } from 'react';
import GymTab from './entreno/GymTab.jsx';
import RunTab from './entreno/RunTab.jsx';
import HyroxTab from './entreno/HyroxTab.jsx';
import SwimTab from './entreno/SwimTab.jsx';
import BikeTab from './entreno/BikeTab.jsx';
import OtherTab from './entreno/OtherTab.jsx';
import TrainAssistant from './entreno/TrainAssistant.jsx';
import Ejercicios from './Ejercicios.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { sportsOf } from '../lib/plan.js';

const TABS = [
  ['gym', 'Gimnasio', (s, st) => s.includes('gym') || st.workouts.length],
  ['run', 'Carrera', (s, st) => s.includes('run') || s.includes('hyrox') || st.runs.length],
  ['bike', 'Ciclismo', (s, st) => s.includes('bike') || (st.rides || []).length],
  ['swim', 'Natación', (s, st) => s.includes('swim') || (st.swims || []).length],
  ['hyrox', 'Hyrox', (s, st) => s.includes('hyrox') || st.hyroxTests.length || st.hyroxSims.length],
  ['otros', 'Otros deportes', () => true],
  ['asistente', 'Asistente', () => true],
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
      <div className="tabs" role="tablist" aria-label="Tipo de entreno">
        {tabs.map(([id, label]) => (
          <button key={id} role="tab" type="button" aria-selected={current === id} className={current === id ? 'on' : ''} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {current === 'gym' && <GymTab />}
      {current === 'run' && <RunTab />}
      {current === 'bike' && <BikeTab />}
      {current === 'hyrox' && <HyroxTab />}
      {current === 'swim' && <SwimTab />}
      {current === 'otros' && <OtherTab />}
      {current === 'asistente' && <TrainAssistant onStarted={() => setTab('gym')} />}
      {current === 'ejercicios' && <Ejercicios embedded />}
    </div>
  );
}
