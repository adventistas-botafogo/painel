// App Adventistas Botafogo: busca sempre a versão mais nova na internet
// e guarda uma cópia para abrir mesmo sem conexão.
const CACHE = 'painel-v48';
const BASE = ['./', 'index.html', 'instalar.html', 'manifest.webmanifest', 'app.css', 'app.js', 'cadastro.js', 'programacao.js', 'agenda-oficial/boletim.js', 'agenda-oficial/boletim.css', 'firebase-config.js', 'icones/icone-192.png', 'icones/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Vídeos (ex.: agenda oficial) vão direto à internet: o navegador pede em pedaços e não guardamos cópia.
  if (req.headers.has('range') || /\.mp4(\?|$)/i.test(req.url)) return;
  const arte = req.url.includes('/artes/');
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && !arte) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});

// Toque numa notificação de aprovação: abre o app em "Meu perfil"
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './#perfil', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if ('focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
