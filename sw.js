const CACHE = 'mes-comptes-4eacb09f'
const FICHIERS = ["./","manifest.webmanifest","icone-180.png","icone-512.png","assets/index-DsDg1jvs.js","assets/index-DQ46IZ4t.css"]
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)))
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((cles) => Promise.all(
    cles.filter((k) => k.startsWith('mes-comptes-') && k !== CACHE).map((k) => caches.delete(k)))))
})
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return
  // ignoreVary : avec « Vary: Origin », la copie ne serait pas reconnue hors ligne.
  e.respondWith(caches.match(e.request, { ignoreVary: true }).then((r) => r || fetch(e.request)))
})
