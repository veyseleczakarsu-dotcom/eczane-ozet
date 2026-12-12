// Eczane Özet service worker: çevrimdışı kabuk + bildirimler
const SURUM = 'eczane-ozet-v2';
const KABUK = ['./', './index.html', './app.js', './style.css', './manifest.webmanifest', './icons/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SURUM).then((c) => c.addAll(KABUK)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== SURUM).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Önce ağ, olmazsa önbellek
  e.respondWith(fetch(e.request).then((r) => {
    const kopya = r.clone();
    caches.open(SURUM).then((c) => c.put(e.request, kopya));
    return r;
  }).catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html'))));
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { govde: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.baslik || 'Eczane Özet', {
    body: d.govde || 'Günün özeti hazır.',
    icon: 'icons/icon-192.png',
    badge: 'icons/badge-96.png',
    tag: d.etiket || 'ozet',
    renotify: true,
    data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const hedef = new URL(e.notification.data?.url || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => {
    for (const w of ws) { if (w.url.startsWith(self.registration.scope)) { w.focus(); return; } }
    return self.clients.openWindow(hedef);
  }));
});
