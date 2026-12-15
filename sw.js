/* Service Worker — PrestaYa Ruleta v3.4 */
const CACHE = 'prestaya-ruleta-v3.4';
const SHELL = ['./', './index.html', './icon-192.png', './icon-512.png'];

// Instala la versión nueva en segundo plano (sin aplicarla todavía)
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache =>
      Promise.allSettled(SHELL.map(url => cache.add(new Request(url, { cache: 'reload' }))))
    )
  );
});

// La app pide aplicar la actualización cuando el usuario toca "Actualizar"
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  // El acortador de enlaces siempre va directo a internet (nunca se guarda en caché)
  if (new URL(req.url).hostname.endsWith('is.gd')) return;

  // Páginas: se abre la versión instalada al instante (también sin internet).
  // Las versiones nuevas se aplican con el botón "Actualizar".
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE).then(cache =>
        cache.match('./index.html').then(cached => cached || fetch(req).then(res => {
          if (res && res.ok) cache.put('./index.html', res.clone());
          return res;
        }))
      ).catch(() => fetch(req))
    );
    return;
  }

  // Resto (Tailwind, fuentes, iconos): copia guardada al instante y se actualiza en segundo plano
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(cached => {
      const network = fetch(req)
        .then(res => {
          if (res && (res.ok || res.type === 'opaque')) {
            const copy = res.clone();
            caches.open(CACHE).then(c => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
