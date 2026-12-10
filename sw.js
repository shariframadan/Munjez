const CACHE = 'munjez-v2.9.1';
const V = '?v=2.9.1';
const ASSETS = ['./', './index.html', './styles.css'+V, './js/core.js'+V, './js/tasks.js'+V, './js/tools.js'+V, './js/shell.js'+V, './js/azkar.js'+V, './js/push.js'+V, './js/start.js'+V, './manifest.json', './icon-192.png', './icon-512.png', './icon-1024.png', './icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // شبكة أولاً للصفحة (عشان التحديثات توصل)، وبعدها الكاش لو أوفلاين
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { caches.open(CACHE).then(c => c.put('./index.html', r.clone())); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return r; })));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({type: 'window', includeUncontrolled: true}).then(cs => {
    for (const c of cs) { if ('focus' in c) return c.focus(); }
    return clients.openWindow('./index.html');
  }));
});

self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.title || '🔔 منجز', {body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || 'munjez', dir: 'rtl', lang: 'ar', vibrate: [200, 100, 200]}));
});
