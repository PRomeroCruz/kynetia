import { useState } from 'react';
import Library from './ejercicios/Library.jsx';
import MyRoutines from './ejercicios/MyRoutines.jsx';
import MyExercises from './ejercicios/MyExercises.jsx';

const TABS = [
  ['lib', 'Biblioteca'],
  ['routines', 'Mis rutinas'],
  ['exercises', 'Mis ejercicios']
];

export default function Ejercicios() {
  const [tab, setTab] = useState(() => {
    const wanted = sessionStorage.getItem('kynetia-ex-tab');
    sessionStorage.removeItem('kynetia-ex-tab');
    return wanted || 'lib';
  });

  return (
    <div className="page">
      <div className="tabs" role="tablist" aria-label="Ejercicios">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" type="button" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'lib' && <Library />}
      {tab === 'routines' && <MyRoutines />}
      {tab === 'exercises' && <MyExercises />}
    </div>
  );
}
