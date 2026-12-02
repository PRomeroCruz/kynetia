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
const writeMeta = (m) => localStorage.setItem(META_KEY, JSON.stringify(m));

/* ¿Hay algo apuntado en este dispositivo? */
const hasLocalData = (s) =>
  s.workouts.length + s.runs.length + s.body.length + Object.keys(s.food).length + Object.keys(s.habits).length + s.hyroxTests.length > 0;

export function AccountProvider({ children }) {
  const { state, importData, resetData, updateSettings, notify } = useStore();
  const [user, setUser] = useState(null);
  const [server, setServer] = useState('checking'); // checking | ok | none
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
      writeMeta({ userId: readMeta().userId, version, dirty: false });
      setSync({ status: 'saved', at: new Date() });
    },
    [importData]
  );

  /* Sube los datos actuales */
  const push = useCallback(async ({ force = false } = {}) => {
    const meta = readMeta();
    if (!meta.userId || busy.current) return;
    busy.current = true;
    setSync((s) => ({ ...s, status: 'saving' }));
    try {
      const r = await api('/data', { method: 'PUT', body: { data: stateRef.current, baseVersion: meta.version || 0, force } });
      writeMeta({ ...readMeta(), version: r.version, dirty: false });
      setSync({ status: 'saved', at: new Date(r.updatedAt) });
    } catch (e) {
      if (e.status === 409) setConflict({ ...e.body, reason: 'newer' });
      else if (e.status === 401) {
        setUser(null);
        writeMeta({});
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
      setUser(u);
      if (!stateRef.current.settings.nombre && u.name) updateSettings({ nombre: u.name });
      const meta = readMeta();
      if (meta.userId === u.id) return pull();
      const r = await api('/data');
      const local = hasLocalData(stateRef.current);
      if (!r.version) {
        writeMeta({ userId: u.id, version: 0, dirty: true });
        if (!local) skip.current = true;
        return push();
      }
      writeMeta({ userId: u.id, version: 0, dirty: false });
      if (!local) applyRemote(r.data, r.version);
      else setConflict({ ...r, reason: 'first' });
    },
    [applyRemote, pull, push, updateSettings]
  );

  // ¿Hay servidor y sesión abierta?
  useEffect(() => {
    api('/auth/me')
      .then((r) => {
        setServer('ok');
        if (r.user) link(r.user).catch(() => {});
      })
      .catch((e) => setServer(e.offline && readMeta().userId ? 'ok' : 'none'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cada cambio local se sube 1,5 s después
  useEffect(() => {
    if (skip.current) {
      skip.current = false;
      return;
    }
    const meta = readMeta();
    if (!meta.userId) return;
    writeMeta({ ...meta, dirty: true });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => push(), 1500);
  }, [state, push]);

  // Al volver a la app o recuperar la conexión
  useEffect(() => {
    const onFocus = () => document.visibilityState === 'visible' && user && pull();
    const onOnline = () => user && pull();
    document.addEventListener('visibilitychange', onFocus);
    window.addEventListener('online', onOnline);
    return () => {
      document.removeEventListener('visibilitychange', onFocus);
      window.removeEventListener('online', onOnline);
    };
  }, [user, pull]);

  const login = useCallback(
    async (email, password) => {
      const r = await api('/auth/login', { method: 'POST', body: { email, password } });
      setServer('ok');
      await link(r.user);
      return r.user;
    },
    [link]
  );

  const register = useCallback(
    async (name, email, password) => {
      const r = await api('/auth/register', { method: 'POST', body: { name, email, password } });
      setServer('ok');
      await link(r.user);
      return r.user;
    },
    [link]
  );

  const logout = useCallback(
    async ({ wipe = false } = {}) => {
      clearTimeout(timer.current);
      if (readMeta().dirty) await push().catch(() => {});
      await api('/auth/logout', { method: 'POST' }).catch(() => {});
      writeMeta({});
      setUser(null);
      setSync({ status: 'idle', at: null });
      if (wipe) {
        skip.current = true;
        resetData();
      }
    },
    [push, resetData]
  );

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
      setUser(null);
      setSync({ status: 'idle', at: null });
    },
    []
  );

  const value = useMemo(
    () => ({ user, server, sync, conflict, login, register, logout, resolveConflict, syncNow: () => (readMeta().dirty ? push() : pull()), changeName, changePassword, deleteAccount }),
    [user, server, sync, conflict, login, register, logout, resolveConflict, push, pull, changeName, changePassword, deleteAccount]
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export const useAccount = () => useContext(AccountContext);
