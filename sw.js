// Çevrimdışı çalışma: önce internetten en yeni sürümü dener, yoksa kayıtlı kopyayı kullanır.
const CACHE = 'fairy-notebook-v11';
const SHELL = [
  './', 'index.html', 'css/app.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-512.png',
  'js/app.js', 'js/editor.js', 'js/model.js', 'js/templates.js', 'js/render.js', 'js/stickers.js', 'js/db.js',
  'js/beautify.js', 'js/shapes.js', 'js/journal-templates.js', 'js/pdfio.js', 'js/zip.js', 'js/photosticker.js', 'js/ui.js', 'vendor/pdf-lib.esm.min.js', 'vendor/perfect-freehand.mjs',
];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((r) => r || caches.match('index.html')))
  );
});
