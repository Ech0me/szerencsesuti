const CACHE = 'suti-v19';
const FILES = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png', 'fuse.mp3'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith('suti-') && k !== CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});
// Network first, so updates show up; cache is the offline fallback
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.status === 200) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

self.addEventListener('periodicsync', e => {
  if (e.tag !== 'daily-suti') return;
  e.waitUntil((async () => {
    const c = await caches.open('state-suti'), today = new Date().toDateString();
    const last = async k => { const r = await c.match(k); return r ? r.text() : ''; };
    if (new Date().getHours() < 8 || await last('seen') === today || await last('sent') === today) return;
    await self.registration.showNotification('Szerencsesüti', { body: 'Vár a mai sütid! 🥠', icon: 'icon-192.png', tag: 'daily' });
    await c.put('sent', new Response(today));
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.openWindow('./'));
});
