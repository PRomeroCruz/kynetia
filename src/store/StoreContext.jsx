import { uid } from '../lib/id.js';
import { registerCustomExercises } from '../lib/training.js';
import { setActivePlan } from '../lib/plan.js';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

/* =========================================================
   Estado global de Kynetia
   Un único objeto con todos los datos del usuario, guardado
   en localStorage. En la fase 10 se sustituirá por la API.
   ========================================================= */

const STORAGE_KEY = 'kynetia-data';
const SCHEMA_VERSION = 1;

export const INITIAL_STATE = {
  version: SCHEMA_VERSION,
  settings: {
    nombre: '',
    bio: '',
    avatar: null, // imagen en base64 (JPEG pequeño)
    // Objetivos diarios
    aguaObj: 12, // vasos de 250 ml
    pasosObj: 8000,
    suenoObj: 7.5, // horas
    // Metabolismo
    altura: 184, // cm
    edad: null,
    sexo: 'h', // h = hombre, m = mujer
    grasa: null, // % de grasa (opcional)
    objetivo: 'volumen', // definir | mantener | volumen
    tema: 'oscuro', // oscuro | claro | auto
    avisos: false, // notificaciones del sistema
  },
  // Se irán usando en las próximas fases
  body: [], // pesos y medidas
  runs: [], // carreras
  workouts: [], // sesiones de gimnasio
  food: {}, // comidas por día
  habits: {}, // agua, sueño, pasos y creatina por día
  hyroxTests: [], // tiempos por estación
  hyroxSims: [], // simulaciones completas
  customExercises: [], // ejercicios creados por el usuario
  customRoutines: [], // rutinas creadas por el usuario
  customFoods: [], // alimentos creados por el usuario
  templates: null, // comidas guardadas (null = las de por defecto)
  goals: [], // objetivos de progreso
  measures: [], // medidas corporales (cm)
  swims: [], // natación
  rides: [], // ciclismo
  activities: [], // otros deportes (pádel, fútbol…)
  plan: null, // plan generado (null = el de por defecto)
  daySwaps: {} // días del plan intercambiados { fecha: otraFecha }
};

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const data = JSON.parse(raw);
    return merge(INITIAL_STATE, data);
  } catch {
    return INITIAL_STATE;
  }
}

/* Mezcla los datos guardados con el estado inicial, para que
   las claves nuevas de futuras versiones siempre existan. */
function merge(base, saved) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return base;
  return {
    ...base,
    ...saved,
    settings: { ...base.settings, ...(saved.settings || {}) },
    version: SCHEMA_VERSION
  };
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [state, setState] = useState(load);
  const [toast, setToast] = useState(null);
  const [toastOn, setToastOn] = useState(false);

  // Los ejercicios propios se registran antes de pintar para que exInfo() los conozca
  registerCustomExercises(state.customExercises);
  setActivePlan(state); // plan generado y días cambiados
  const toastTimer = useRef();

  // Guarda en localStorage cada vez que cambia el estado (agrupando cambios rápidos)
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        /* almacenamiento lleno o bloqueado: se mantiene en memoria */
      }
    }, 300);
    return () => clearTimeout(id);
  }, [state]);

  /* Aviso flotante. `action` opcional: { label, run } (por ejemplo, «Deshacer») */
  const notify = useCallback((message, action = null) => {
    setToast({ message, action });
    setToastOn(true);
    clearTimeout(toastTimer.current);
    // Se oculta con la animación sin borrar el texto (si no, queda una cápsula vacía)
    toastTimer.current = setTimeout(() => setToastOn(false), action ? 5000 : 2400);
  }, []);

  const updateSettings = useCallback((patch) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  /* Hábitos de un día: agua, sueño, pasos, creatina, estado, entreno hecho… */
  const setHabit = useCallback((d, patch) => {
    setState((s) => {
      const day = { ...(s.habits[d] || {}), ...patch };
      Object.keys(day).forEach((k) => day[k] == null && delete day[k]);
      return { ...s, habits: { ...s.habits, [d]: day } };
    });
  }, []);

  /* Peso de un día (si ya hay registro ese día, se sustituye) */
  const setWeight = useCallback((d, peso) => {
    setState((s) => {
      const others = s.body.filter((b) => b.d !== d);
      const prev = s.body.find((b) => b.d === d) || { id: uid(), d };
      return { ...s, body: [...others, { ...prev, peso }].sort((a, b) => (a.d < b.d ? -1 : 1)) };
    });
  }, []);

  /* Añadir o quitar elementos de una lista (workouts, runs, hyroxTests…) */
  const addItem = useCallback((list, item) => {
    setState((s) => ({ ...s, [list]: [...(s[list] || []), { id: uid(), ...item }] }));
  }, []);

  const stateRef = useRef(state);
  stateRef.current = state;
  const LIST_NAMES = { workouts: 'Sesión borrada', runs: 'Carrera borrada', goals: 'Objetivo borrado', customRoutines: 'Rutina borrada', hyroxTests: 'Test borrado', hyroxSims: 'Simulación borrada', swims: 'Natación borrada', rides: 'Salida borrada', activities: 'Actividad borrada' };

  /* Borra un elemento y ofrece deshacerlo durante unos segundos */
  const removeItem = useCallback((list, id) => {
    const arr = stateRef.current[list] || [];
    const index = arr.findIndex((x) => x.id === id);
    const item = arr[index];
    setState((s) => ({ ...s, [list]: (s[list] || []).filter((x) => x.id !== id) }));
    if (item)
      notify(LIST_NAMES[list] || 'Borrado', {
        label: 'Deshacer',
        run: () =>
          setState((s) => {
            if (s[list].some((x) => x.id === id)) return s;
            const next = [...s[list]];
            next.splice(Math.min(index, next.length), 0, item);
            return { ...s, [list]: next };
          })
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateItem = useCallback((list, id, patch) => {
    setState((s) => ({ ...s, [list]: s[list].map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  }, []);

  /* Comida de un día */
  const addFood = useCallback((d, item) => {
    setState((s) => ({ ...s, food: { ...s.food, [d]: [...(s.food[d] || []), { id: uid(), ...item }] } }));
  }, []);

  const removeFood = useCallback((d, id) => {
    const arr = stateRef.current.food[d] || [];
    const index = arr.findIndex((x) => x.id === id);
    const item = arr[index];
    setState((s) => ({ ...s, food: { ...s.food, [d]: (s.food[d] || []).filter((x) => x.id !== id) } }));
    if (item)
      notify(`Quitado: ${item.n}`, {
        label: 'Deshacer',
        run: () =>
          setState((s) => {
            const cur = s.food[d] || [];
            if (cur.some((x) => x.id === id)) return s;
            const next = [...cur];
            next.splice(Math.min(index, next.length), 0, item);
            return { ...s, food: { ...s.food, [d]: next } };
          })
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const importData = useCallback((data) => {
    setState(merge(INITIAL_STATE, data));
  }, []);

  const resetData = useCallback(() => setState(INITIAL_STATE), []);

  const value = useMemo(
    () => ({ state, setState, updateSettings, setHabit, setWeight, addItem, removeItem, updateItem, addFood, removeFood, importData, resetData, notify }),
    [state, updateSettings, setHabit, setWeight, addItem, removeItem, updateItem, addFood, removeFood, importData, resetData, notify]
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
      <div className={`toast ${toastOn ? 'on' : ''} ${toast?.action ? 'has-action' : ''}`} role="status" aria-live="polite">
        {toast?.message && <span className="toast-msg">{toast.message}</span>}
        {toast?.action && (
          <button
            type="button"
            className="toast-action"
            tabIndex={toastOn ? 0 : -1}
            onClick={() => {
              toast.action.run();
              setToastOn(false);
            }}
          >
            {toast.action.label}
          </button>
        )}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore debe usarse dentro de <StoreProvider>');
  return ctx;
}
