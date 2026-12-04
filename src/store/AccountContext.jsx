import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { useStore } from './StoreContext.jsx';

/* =========================================================
   Cuenta y sincronización
   La app funciona siempre con los datos del navegador. Si hay
   sesión, cada cambio se sube al servidor (con un pequeño retraso)
   y al abrirla se descargan los cambios de otros dispositivos.
   ========================================================= */
const META_KEY = 'kynetia-sync';
const AccountContext = createContext(null);

const readMeta = () => {
  try {
    return JSON.parse(localStorage.getItem(META_KEY)) || {};
  } catch {
    return {};
  }
};
/* Usuario de los datos que tiene esta pestaña en memoria */
let knownUserId = readMeta().userId || null;
const writeMeta = (m) => {
  knownUserId = m.userId || null;
  localStorage.setItem(META_KEY, JSON.stringify(m));
};

/* ¿Hay algo apuntado en este dispositivo? */
const hasLocalData = (s) =>
  s.workouts.length + s.runs.length + s.body.length + Object.keys(s.food).length + Object.keys(s.habits).length + s.hyroxTests.length > 0;

/* Pestañas recordadas (Perfil, Entreno, Progreso…): al cerrar sesión o entrar se vuelve a empezar desde la primera */
function clearRemembered() {
  try {
    Object.keys(sessionStorage)
      .filter((k) => k.startsWith('kynetia-') && k !== 'kynetia-chunk-reload')
      .forEach((k) => sessionStorage.removeItem(k));
  } catch {
    /* sin sessionStorage */
  }
}

export function AccountProvider({ children }) {
  const { state, importData, resetData, updateSettings, notify } = useStore();
  const [user, setUser] = useState(null);
  // Sin sesión guardada en este dispositivo, la pantalla de acceso sale al momento (sin esperar a /auth/me)
  const [server, setServer] = useState(() => (readMeta().user ? 'checking' : 'ok')); // checking | ok | none
  const [sync, setSync] = useState({ status: 'idle', at: null }); // idle | saving | saved | offline | error
  const [conflict, setConflict] = useState(null); // { data, version, updatedAt, reason }
  const stateRef = useRef(state);
  const skip = useRef(true); // no subir los cambios que vienen del servidor
  const timer = useRef(null);
  const busy = useRef(false);
  stateRef.current = state;

  const applyRemote = useCallback(
    (data, version) => {
      skip.current = true;
      importData(data);
      writeMeta({ ...readMeta(), version, dirty: false });
      setSync({ status: 'saved', at: new Date() });
    },
    [importData]
  );

  /* Sube los datos actuales */
  const push = useCallback(async ({ force = false } = {}) => {
    const meta = readMeta();
    // Nunca se suben datos si la cuenta guardada ya no es la de esta pestaña
    if (!meta.userId || meta.userId !== knownUserId || busy.current) return;
    busy.current = true;
    setSync((s) => ({ ...s, status: 'saving' }));
    try {
      const r = await api('/data', { method: 'PUT', body: { data: stateRef.current, baseVersion: meta.version || 0, force } });
      writeMeta({ ...readMeta(), version: r.version, dirty: false });
      setSync({ status: 'saved', at: new Date(r.updatedAt) });
    } catch (e) {
      if (e.status === 409) setConflict({ ...e.body, reason: 'newer' });
      else if (e.status === 401) {
        // Sesión caducada: se vuelve a pedir entrar; los datos de este usuario se quedan
        setUser(null);
        setSync({ status: 'idle', at: null });
      } else setSync((s) => ({ ...s, status: e.offline ? 'offline' : 'error' }));
    } finally {
      busy.current = false;
    }
  }, []);

  /* Descarga cambios de otros dispositivos */
  const pull = useCallback(async () => {
    const meta = readMeta();
    if (!meta.userId) return;
    try {
      const r = await api('/data');
      if (r.version > (meta.version || 0)) {
        if (meta.dirty) setConflict({ ...r, reason: 'newer' });
        else applyRemote(r.data, r.version);
      } else if (meta.dirty) push();
      else setSync((s) => ({ status: 'saved', at: s.at || (r.updatedAt && new Date(r.updatedAt)) }));
    } catch (e) {
      if (e.offline) setSync((s) => ({ ...s, status: 'offline' }));
    }
  }, [applyRemote, push]);

  /* Al entrar: unir la cuenta con los datos de este dispositivo */
  const link = useCallback(
    async (u) => {
      const meta = readMeta();
      // Mismo usuario de siempre en este dispositivo: solo traer cambios
      if (meta.userId === u.id) {
        writeMeta({ ...meta, user: u });
        setUser(u);
        return pull();
      }
      // Otro usuario entra en este dispositivo: se quitan los datos del anterior
      if (meta.userId) {
        skip.current = true;
        resetData();
        stateRef.current = { ...stateRef.current, workouts: [], runs: [], body: [], food: {}, habits: {}, hyroxTests: [] };
        writeMeta({ userId: u.id, user: u, version: 0, dirty: false });
        setUser(u);
        const r = await api('/data');
        if (r.version) applyRemote(r.data, r.version);
        else if (u.name) updateSettings({ nombre: u.name });
        return;
      }
      setUser(u);
      if (!stateRef.current.settings.nombre && u.name) updateSettings({ nombre: u.name });
      const r = await api('/data');
      const local = hasLocalData(stateRef.current);
      if (!r.version) {
        writeMeta({ userId: u.id, user: u, version: 0, dirty: true });
        if (!local) skip.current = true;
        return push();
      }
      writeMeta({ userId: u.id, user: u, version: 0, dirty: false });
      if (!local) applyRemote(r.data, r.version);
      else setConflict({ ...r, reason: 'first' });
    },
    [applyRemote, pull, push, updateSettings, resetData]
  );

  // ¿Hay servidor y sesión abierta?
  // Si este dispositivo ya tenía sesión, la app se abre al momento con ella (sin esperar a la red,
  // que en el iPhone tarda al despertar) y la sesión se comprueba por detrás.
  useEffect(() => {
    const saved = readMeta();
    const optimistic = !!(saved.user && saved.userId === saved.user.id);
    if (optimistic) {
      setUser(saved.user);
      setServer('ok');
    }
    api('/auth/me')
      .then((r) => {
        if (r.user) return link(r.user).catch(() => {}).finally(() => setServer('ok'));
        // La sesión caducó en el servidor: se vuelve a pedir entrar (los datos se quedan en el dispositivo)
        setUser(null);
        setServer('ok');
      })
      .catch((e) => {
        // Sin conexión pero con sesión guardada: se puede seguir usando la app
        const meta = readMeta();
        if (e.offline && meta.user) {
          setUser(meta.user);
          setSync({ status: 'offline', at: null });
          setServer('offline');
        } else if (!optimistic) setServer(e.offline ? 'offline' : 'none');
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Otra pestaña ha entrado con otra cuenta o ha cerrado sesión: esta se recarga
  // para no quedarse con los datos de la cuenta anterior ni subirlos a la nueva
  useEffect(() => {
    const onStorage = (e) => {
      if (e.storageArea !== localStorage || (e.key !== META_KEY && e.key !== null)) return;
      let next = null;
      try {
        next = JSON.parse(e.newValue || '{}').userId || null;
      } catch {
        /* valor raro: se trata como sin cuenta */
      }
      if (next !== knownUserId) {
        clearTimeout(timer.current);
        window.location.reload();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Cada cambio local se sube casi al momento (0,7 s, para agrupar varios toques seguidos)
  useEffect(() => {
    if (skip.current) {
      skip.current = false;
      return;
    }
    const meta = readMeta();
    if (!meta.userId) return;
    writeMeta({ ...meta, dirty: true });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => push(), 700);
  }, [state, push]);

  // «Pulso»: mientras la app está a la vista pregunta al servidor cada 4 s (15 s si la ventana
  // está detrás de otra) si hay datos nuevos o un entreno en marcha en otro dispositivo.
  // Así lo que haces en el móvil aparece en el ordenador en unos segundos, sin recargar.
  const [remoteLive, setRemoteLive] = useState(null);
  const [friendsLive, setFriendsLive] = useState(null); // { sig, online: [{id,name}], incoming: [...] }
  useEffect(() => {
    if (!user) {
      setRemoteLive(null);
      return undefined;
    }
    let alive = true;
    let timerId;
    let retry;
    let fails = 0;
    const beat = async () => {
      clearTimeout(timerId);
      if (document.visibilityState === 'visible') {
        try {
          const r = await api('/live');
          fails = 0;
          if (!alive) return;
          setRemoteLive(r.live || null);
          if (r.friends) setFriendsLive((prev) => (prev && prev.sig === r.friends.sig && prev.online.map((x) => x.id).join() === r.friends.online.map((x) => x.id).join() ? prev : r.friends));
          if ((r.version || 0) > (readMeta().version || 0) && !busy.current) pull();
        } catch {
          fails += 1;
        }
      }
      if (!alive) return;
      // Si el servidor falla, se espera más antes de volver a preguntar
      const base = document.hasFocus() ? 4000 : 15000;
      timerId = setTimeout(beat, fails ? Math.min(60000, base * 2 ** fails) : base);
    };
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      beat();
      // En el iPhone, al volver de segundo plano la red tarda un momento: segundo intento
      clearTimeout(retry);
      retry = setTimeout(pull, 2500);
    };
    beat();
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    window.addEventListener('online', refresh);
    return () => {
      alive = false;
      clearTimeout(timerId);
      clearTimeout(retry);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pageshow', refresh);
      window.removeEventListener('online', refresh);
    };
  }, [user, pull]);

  /* Contraseña nueva con el enlace del correo: entra directamente */
  const resetPassword = useCallback(
    async (token, password) => {
      const r = await api('/auth/reset', { method: 'POST', body: { token, password } });
      setServer('ok');
      await link(r.user);
      return r.user;
    },
    [link]
  );

  const login = useCallback(
    async (email, password) => {
      const r = await api('/auth/login', { method: 'POST', body: { email, password } });
      clearRemembered();
      setServer('ok');
      await link(r.user);
      return r.user;
    },
    [link]
  );

  const register = useCallback(
    async (name, email, password) => {
      const r = await api('/auth/register', { method: 'POST', body: { name, email, password } });
      clearRemembered();
      setServer('ok');
      await link(r.user);
      return r.user;
    },
    [link]
  );

  /* Cerrar sesión: sube lo pendiente y quita los datos de este dispositivo
     (están guardados en la cuenta) */
  const logout = useCallback(async () => {
    clearTimeout(timer.current);
    if (readMeta().dirty) await push().catch(() => {});
    if (readMeta().dirty) throw new Error('Hay cambios sin subir y no hay conexión. Conéctate y vuelve a intentarlo.');
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
    writeMeta({});
    clearRemembered();
    skip.current = true;
    resetData();
    setUser(null);
    setSync({ status: 'idle', at: null });
    window.location.hash = 'acceso';
  }, [push, resetData]);

  /* El usuario elige qué datos se quedan cuando hay dos versiones */
  const resolveConflict = useCallback(
    async (choice) => {
      const c = conflict;
      setConflict(null);
      if (!c) return;
      if (choice === 'server') {
        applyRemote(c.data, c.version);
        notify('Cargados los datos de tu cuenta');
      } else {
        writeMeta({ ...readMeta(), version: c.version, dirty: true });
        await push({ force: true });
        notify('Tu cuenta tiene ahora los datos de este dispositivo');
      }
    },
    [conflict, applyRemote, push, notify]
  );

  const changeName = useCallback(async (name) => {
    const r = await api('/auth/me', { method: 'PATCH', body: { name } });
    setUser(r.user);
  }, []);

  const changePassword = useCallback((current, next) => api('/auth/password', { method: 'POST', body: { current, next } }), []);

  const deleteAccount = useCallback(
    async (password) => {
      await api('/auth/me', { method: 'DELETE', body: { password } });
      writeMeta({});
      skip.current = true;
      resetData();
      setUser(null);
      setSync({ status: 'idle', at: null });
      window.location.hash = 'acceso';
    },
    [resetData]
  );

  const value = useMemo(
    () => ({ user, server, sync, conflict, remoteLive, friendsLive, login, register, resetPassword, logout, resolveConflict, syncNow: () => (readMeta().dirty ? push() : pull()), changeName, changePassword, deleteAccount }),
    [user, server, sync, conflict, remoteLive, friendsLive, login, register, resetPassword, logout, resolveConflict, push, pull, changeName, changePassword, deleteAccount]
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export const useAccount = () => useContext(AccountContext);
