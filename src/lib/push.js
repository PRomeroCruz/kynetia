import { api } from './api.js';

/* =========================================================
   Suscripción a notificaciones push en este navegador
   (para recibir avisos aunque Kynetia esté cerrada)
   ========================================================= */
const toBytes = (b64) => {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};

async function registration() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;
  return (await navigator.serviceWorker.getRegistration()) || null;
}

/* ¿Puede este navegador recibir push con la app cerrada? */
export async function pushSupport() {
  const reg = await registration();
  if (!reg) return { ok: false, reason: 'sw' };
  try {
    const { publicKey } = await api('/push/key');
    if (!publicKey) return { ok: false, reason: 'server' };
    return { ok: true, publicKey, reg };
  } catch {
    return { ok: false, reason: 'server' };
  }
}

export async function subscribePush() {
  const s = await pushSupport();
  if (!s.ok) return s;
  const sub = (await s.reg.pushManager.getSubscription()) || (await s.reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(s.publicKey) }));
  await api('/push/subscribe', { method: 'POST', body: sub.toJSON() });
  return { ok: true };
}

export async function unsubscribePush() {
  const reg = await registration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await api('/push/unsubscribe', { method: 'POST', body: { endpoint: sub.endpoint } }).catch(() => {});
  await sub.unsubscribe().catch(() => {});
}

export const testPush = () => api('/push/test', { method: 'POST', body: {} });

/* Estado al abrir Ajustes: ¿este dispositivo ya está suscrito? (sin pedir permisos) */
export async function pushStatus() {
  const reg = await registration();
  if (!reg) return 'sw';
  const sub = await reg.pushManager.getSubscription().catch(() => null);
  return sub ? 'ok' : null;
}
