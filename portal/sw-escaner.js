// El escáner de entradas ya no existe: este trabajador se retira solo y limpia su caché.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const nombres = await caches.keys();
    await Promise.all(nombres.map((n) => caches.delete(n)));
    await self.registration.unregister();
  })());
});
