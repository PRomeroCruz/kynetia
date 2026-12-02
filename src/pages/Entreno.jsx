import { useEffect, useState } from 'react';
import GymTab from './entreno/GymTab.jsx';
import RunTab from './entreno/RunTab.jsx';
import HyroxTab from './entreno/HyroxTab.jsx';
import SwimTab from './entreno/SwimTab.jsx';
import Ejercicios from './Ejercicios.jsx';

const TABS = [
  ['gym', 'Gimnasio'],
  ['run', 'Carrera'],
  ['hyrox', 'Hyrox'],
  ['swim', 'Natación'],
  ['ejercicios', 'Ejercicios']
];

export default function Entreno() {
  const [tab, setTab] = useState(() => sessionStorage.getItem('kynetia-tab') || 'gym');
  useEffect(() => {
    sessionStorage.removeItem('kynetia-tab');
  }, []);

  return (
    <div className="page">
      <div className="tabs" role="tablist" aria-label="Tipo de entreno">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" type="button" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'gym' && <GymTab />}
      {tab === 'run' && <RunTab />}
      {tab === 'hyrox' && <HyroxTab />}
      {tab === 'swim' && <SwimTab />}
      {tab === 'ejercicios' && <Ejercicios embedded />}
    </div>
  );
}
