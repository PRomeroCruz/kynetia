import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocalState } from '../hooks/useLocalState.js';
import { api } from '../lib/api.js';
import { completeNext, draftCounts, nextText } from '../lib/workout.js';
import { useAccount } from './AccountContext.jsx';

/* =========================================================
   Entreno en curso (para toda la app)
   - La sesión y el descanso se guardan en el dispositivo:
     si cambias de app o el móvil recarga la página, siguen ahí.
   - Se manda un resumen al servidor para verlo en Hoy desde
     otro dispositivo y para que avise al acabar el descanso.
   - En Android sale una notificación fija con «Serie hecha».
   ========================================================= */
const WorkoutContext = createContext(null);
const LIVE_TAG = 'kynetia-live';
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

async function swReg() {
  try {
    return 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
  } catch {
    return null;
  }
}

export function WorkoutProvider({ children }) {
  const { user } = useAccount();
  const [draft, setDraft] = useLocalState('kynetia-draft', null);
  const [remote, setRemote] = useState(null); // sesión abierta en otro dispositivo
  const [serverAlarm, setServerAlarm] = useState(false); // el servidor avisará al acabar el descanso
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const counts = draft ? draftCounts(draft) : { done: 0, total: 0 };
  const next = draft ? nextText(draft) : '';
  const restOn = !!(draft?.rest && draft.rest.end > Date.now());
  // Solo se avisa al servidor cuando cambia algo que importa (no en cada tecla)
  const summary = draft ? JSON.stringify([draft.rn, draft.start, counts.done, counts.total, next, draft.rest?.token, restOn]) : 'none';

  useEffect(() => {
    if (!user) return undefined;
    const id = setTimeout(() => {
      const d = draftRef.current;
      const body = d
        ? {
            live: { title: d.rn, rut: d.rut, start: d.start, done: counts.done, total: counts.total, current: d.rest?.name || '', next, device: isIOS() ? 'iPhone' : /Android/.test(navigator.userAgent) ? 'Android' : 'ordenador' },
            rest: d.rest && d.rest.end > Date.now() ? d.rest : null
          }
        : { live: null, rest: null };
      api('/live', { method: 'PUT', body })
        .then((r) => setServerAlarm(!!r.alarm))
        .catch(() => setServerAlarm(false));
    }, 500);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summary, user?.id]);

  // ¿Estás entrenando en otro dispositivo? (se mira al abrir, al volver y cada 30 s)
  useEffect(() => {
    if (!user || draft) {
      setRemote(null);
      return undefined;
    }
    let alive = true;
    let fails = 0;
    const look = () => {
      // Si el servidor falla varias veces seguidas, deja de preguntar hasta la próxima vez que abras la app
      if (document.visibilityState !== 'visible' || fails >= 3) return;
      api('/live')
        .then((r) => {
          fails = 0;
          if (alive) setRemote(r.live);
        })
        .catch(() => {
          fails += 1;
        });
    };
    look();
    const id = setInterval(look, 30000);
    document.addEventListener('visibilitychange', look);
    return () => {
      alive = false;
      clearInterval(id);
      document.removeEventListener('visibilitychange', look);
    };
  }, [user, draft]);

  // Botón «Serie hecha» de la notificación (Android)
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return undefined;
    const onMsg = (e) => {
      if (e.data?.type === 'kynetia-set-done') setDraft((d) => (d ? completeNext(d) : d));
    };
    navigator.serviceWorker.addEventListener('message', onMsg);
    return () => navigator.serviceWorker.removeEventListener('message', onMsg);
  }, [setDraft]);

  // Notificación fija «Entrenando» (Android; en iPhone no admite botones)
  useEffect(() => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted' || isIOS()) return;
    swReg().then(async (reg) => {
      if (!reg) return;
      if (!draft) {
        (await reg.getNotifications({ tag: LIVE_TAG })).forEach((n) => n.close());
        return;
      }
      const restText = restOn ? `Descansando · ` : '';
      reg
        .showNotification(`Entrenando · ${draft.rn}`, {
          body: `${restText}${counts.done}/${counts.total} series${next ? ` · Siguiente: ${next}` : ' · ¡Todo hecho!'}`,
          tag: LIVE_TAG,
          icon: '/kynetia-192.png',
          badge: '/kynetia-192.png',
          silent: true,
          renotify: false,
          requireInteraction: true,
          data: { url: '/#entreno' },
          actions: next ? [{ action: 'set-done', title: '✓ Serie hecha' }, { action: 'open', title: 'Abrir' }] : [{ action: 'open', title: 'Abrir' }]
        })
        .catch(() => {});
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summary]);

  const discard = useCallback(() => setDraft(null), [setDraft]);

  const value = useMemo(
    () => ({ draft, setDraft, discard, counts, next, remote, serverAlarm, restOn }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [draft, remote, serverAlarm, restOn]
  );
  return <WorkoutContext.Provider value={value}>{children}</WorkoutContext.Provider>;
}

export const useWorkout = () => useContext(WorkoutContext);
