// Remove only the legacy web app's caches. Never cache authenticated responses.
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      await self.clients.claim()
      for (const name of await caches.keys()) {
        if (/^harcama-takip-(static|api)-/.test(name)) await caches.delete(name)
      }
      await self.registration.unregister()
    })(),
  ),
)
