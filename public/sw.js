/* =========================================================
   Service worker de Kynetia
   - La página: primero red, y si no hay conexión, la guardada.
   - JS, CSS, imágenes y fuentes: se sirven de la caché al momento
     y se actualizan por detrás.
   Sube VERSION cuando cambies este archivo.
   ========================================================= */
const VERSION = 'kynetia-v22';
const CORE = ['/', '/index.html', '/manifest.webmanifest', '/kynetia.svg', '/kynetia-192.png', '/kynetia-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  const fonts = url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com');
  if (!sameOrigin && !fonts) return;
  if (sameOrigin && url.pathname.startsWith('/api')) return; // la API siempre va a la red

  // Navegación: red primero, caché si no hay conexión
  // Si la red no contesta en 4 s (móvil recién despertado), se abre la copia guardada
  if (request.mode === 'navigate') {
    const net = fetch(request).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put('/index.html', copy));
      }
      return res;
    });
    const slow = new Promise((resolve) => setTimeout(resolve, 4000)).then(() => caches.match('/index.html'));
    event.respondWith(
      Promise.race([net.catch(() => caches.match('/index.html')), slow.then((hit) => hit || net)]).then((r) => r || net)
    );
    return;
  }

  // Recursos: caché al momento y actualización en segundo plano
  event.respondWith(
    caches.open(VERSION).then((cache) =>
      cache.match(request).then((hit) => {
        const net = fetch(request)
          .then((res) => {
            if (res && (res.ok || res.type === 'opaque')) cache.put(request, res.clone());
            return res;
          })
          .catch(() => hit);
        return hit || net;
      })
    )
  );
});

// Aviso que llega del servidor aunque la app esté cerrada
self.addEventListener('push', (event) => {
  let msg = {};
  try {
    msg = event.data ? event.data.json() : {};
  } catch {
    msg = { body: event.data?.text() };
  }
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (list) => {
      // Fin de descanso con Kynetia abierta y a la vista: la app ya pita, el aviso se quita solo
      const visible = msg.tag === 'kynetia-rest' && list.some((c) => c.visibilityState === 'visible');
      await self.registration.showNotification(msg.title || 'Kynetia', {
        body: msg.body || '',
        icon: '/kynetia-192.png',
        badge: '/kynetia-192.png',
        tag: msg.tag || 'kynetia',
        renotify: !visible,
        silent: visible,
        vibrate: visible ? undefined : [300, 120, 300, 120, 300],
        data: { url: msg.url || '/#hoy' }
      });
      if (visible) {
        await new Promise((r) => setTimeout(r, 3000));
        (await self.registration.getNotifications({ tag: msg.tag })).forEach((n) => n.close());
      }
    })
  );
});

// Al tocar un aviso, abre Kynetia en la sección correspondiente
self.addEventListener('notificationclick', (event) => {
  const url = event.notification.data?.url || '/#hoy';
  // «Serie hecha» desde la notificación de entreno (Android): la app marca la serie
  if (event.action === 'set-done') {
    event.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
        if (list.length) list.forEach((c) => c.postMessage({ type: 'kynetia-set-done' }));
        else return self.clients.openWindow('/#entreno');
      })
    );
    return;
  }
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => 'focus' in c);
      if (open) {
        open.navigate(url);
        return open.focus();
      }
      return self.clients.openWindow(url);
    })
  );
});
