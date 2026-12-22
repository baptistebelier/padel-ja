/* /Pista — service worker : réseau d'abord, copie locale si le réseau coupe.
   En ligne, tout se comporte comme d'habitude (toujours la dernière version) ;
   hors ligne, les pages et fichiers déjà ouverts restent disponibles. */
const CACHE = 'padelja-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // flux temps réel et API : jamais en cache (sauf les images des tournois)
  if (url.pathname.startsWith('/api/') && !url.pathname.startsWith('/api/img/')) return;
  if (req.headers.get('accept') === 'text/event-stream') return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: url.pathname.startsWith('/t/') })
      // /dashboard, /app et /t/<id> renvoient sur la nouvelle /Pista : hors ligne aussi, si sa page est gardée
      .then(r => {
        const m = req.mode === 'navigate' && /^\/(?:dashboard|app|t\/([\w-]+))$/.exec(url.pathname);
        return m ? caches.match('/club/pista.html').then(n => (n ? Response.redirect('/club/pista.html' + (m[1] ? '#/tournoi/' + m[1] : ''), 302) : r)) : r;
      })
      .then(r => r || new Response('Hors ligne', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })))
  );
});

/* notifications : un adhérent s'inscrit à un tournoi depuis /Buvette */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || '/Pista', { body: d.body || '', icon: '/img/app-icon-180.png?v=ja3', badge: '/img/app-icon-180.png?v=ja3', tag: d.tag, data: { url: d.url || '/app' }, renotify: !!d.tag }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/app', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const w = l.find(c => c.url === url) || l[0];
    if (w) return (w.navigate ? w.navigate(url) : Promise.resolve(w)).then(c => (c || w).focus());
    return self.clients.openWindow(url);
  }));
});

