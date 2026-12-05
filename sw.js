// Painel Adventistas Botafogo: busca sempre a versão mais nova na internet
// e guarda uma cópia para abrir mesmo sem conexão.
const CACHE = 'painel-v4';
const BASE = ['./', 'index.html', 'dados.json', 'manifest.webmanifest', 'app.css', 'app.js', 'icones/icone-192.png', 'icones/apple-touch-icon.png'];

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
  const arte = req.url.includes('/artes/');
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && !arte) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
