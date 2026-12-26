const CACHE = 'controlevida-static-v27';
const STATIC = ['/controlevida/assets/app.css','/controlevida/assets/app.js','/controlevida/assets/themes.css','/controlevida/assets/theme.js','/controlevida/assets/vendor/lucide.min.js','/controlevida/offline.html','/controlevida/assets/icons/icon-192.png','/controlevida/assets/icons/icon-512.png'];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(STATIC)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(Promise.all([caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('controlevida-') && k !== CACHE).map(k => caches.delete(k)))), self.clients.claim()])));
// Lembretes: o servidor manda, o aparelho mostra; tocar abre o app.
self.addEventListener('push', event => {
  let d = {}; try { d = event.data.json(); } catch {}
  event.waitUntil(self.registration.showNotification(d.title || 'Controle Vida', {body: d.body || '', tag: d.tag || 'cv', icon: '/controlevida/assets/icons/icon-192.png', badge: '/controlevida/assets/icons/icon-48.png', data: {url: d.url || '/controlevida/'}}));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = event.notification.data?.url || '/controlevida/';
  event.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(list => {
    const open = list.find(c => new URL(c.url).pathname.startsWith('/controlevida/'));
    return open ? open.focus() : self.clients.openWindow(url);
  }));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  // Personal pages and API responses are never put in an offline cache.
  if (event.request.mode === 'navigate') { event.respondWith(fetch(event.request).catch(() => caches.match('/controlevida/offline.html'))); return; }
  // As fontes dos temas entram no cache quando o tema é usado pela primeira vez; só a do tema escolhido é baixada.
  if (new URL(event.request.url).pathname.startsWith('/controlevida/assets/fonts/')) { event.respondWith(caches.open(CACHE).then(cache => cache.match(event.request).then(hit => hit || fetch(event.request).then(response => { if (response.ok) cache.put(event.request, response.clone()); return response; })))); return; }
  if (STATIC.includes(new URL(event.request.url).pathname)) event.respondWith(fetch(event.request, {cache:'no-cache'}).then(response => {
    if (response.ok) { const copy=response.clone(); event.waitUntil(caches.open(CACHE).then(cache=>cache.put(event.request,copy))); }
    return response;
  }).catch(()=>caches.match(event.request)));
});
