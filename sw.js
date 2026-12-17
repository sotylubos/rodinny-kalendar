// Keeps the app shell available so it opens instantly from the home screen.
const CACHE = 'rk-v49';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'rk-prefs').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // Supabase & Google go straight to network
  if (url.search.includes('code=')) return; // login redirect
  // network first for the page, cache as fallback (offline)
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});

self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (_) { d = { title: 'Šotendář', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(caches.open('rk-prefs').then(c => c.match('silent')).catch(() => null).then(s => self.registration.showNotification(d.title || 'Šotendář', {
    body: d.body || '', tag: d.tag, renotify: !!d.tag && !s, silent: !!s, icon: 'icon.svg', data: { url: d.url || './' }
  })));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) return c.focus(); }
    return clients.openWindow(new URL(e.notification.data.url, self.registration.scope).href);
  }));
});
