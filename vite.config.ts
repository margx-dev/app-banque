import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { defineConfig, type Plugin } from 'vite'

/** Écrit sw.js avec la liste des fichiers à garder pour fonctionner sans réseau. */
function horsLigne(): Plugin {
  return {
    name: 'hors-ligne',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const fichiers = ['./', 'manifest.webmanifest', 'icone-180.png', 'icone-512.png',
        ...Object.keys(bundle).filter((f) => f !== 'index.html')]
      const version = createHash('sha256').update(fichiers.join()).digest('hex').slice(0, 8)
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `const CACHE = 'mes-comptes-${version}'
const FICHIERS = ${JSON.stringify(fichiers)}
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
`,
      })
    },
  }
}

export default defineConfig({ base: './', plugins: [react(), horsLigne()] })
