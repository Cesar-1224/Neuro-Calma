/* NeuroCalma — service worker: permite instalar la app y abrirla rápido.
   Los datos (Firestore/Auth) siempre van por red; aquí solo se guardan archivos de la app. */
const VERSION = 'neurocalma-v5.6.1';
const BASICOS = ['/', '/index.html', '/js/motor.js', '/js/memoria.js', '/js/neurocalma-firebase.js', '/js/firebase-config.js', '/js/login.js', '/js/validacion.js', '/js/analisis.js', '/js/mi-espacio.js', '/js/movil.js', '/js/nativo.js', '/js/calma.js', '/js/mejorada.js', '/js/datos-prueba.js', '/js/comentarios.js', '/calma.html', '/mi-espacio.html', '/css/login.css',
  '/base_conocimiento.json', '/revision-biblioteca.json', '/manifest.webmanifest', '/icons/icon-192.png', '/expr/calm_intro.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASICOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sdk = url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/');
  if (url.origin !== self.location.origin && !sdk) return;     // Firestore, Auth, etc.: sin tocar
  const imagen = /\.(png|jpg|svg|webp)$/.test(url.pathname);
  if (sdk || imagen) {                                         // versionados / estáticos: caché primero
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      if (res.ok) { const copia = res.clone(); caches.open(VERSION).then(c => c.put(req, copia)); }
      return res;
    })));
    return;
  }
  e.respondWith(fetch(req).then(res => {                       // HTML/JS/JSON: red primero (actualizaciones al instante)
    if (res.ok) { const copia = res.clone(); caches.open(VERSION).then(c => c.put(req, copia)); }
    return res;
  }).catch(() => caches.match(req).then(r => r || caches.match('/index.html'))));
});
