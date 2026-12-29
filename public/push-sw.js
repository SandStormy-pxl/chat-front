// Importado pelo service worker gerado pelo vite-plugin-pwa.
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data.json();
  } catch {
    /* push sem corpo: usa o texto padrao */
  }
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    // Chat aberto na frente dispensa aviso. A Apple exige notificar sempre.
    const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
    if (!apple && windows.some((w) => w.focused)) return;
    await self.registration.showNotification(data.title || 'Chat', {
      body: data.body || 'Nova mensagem',
      icon: '/pwa-192.png',
      tag: 'chat',
      renotify: true,
    });
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (windows.length) return windows[0].focus();
    return self.clients.openWindow('/');
  })());
});
