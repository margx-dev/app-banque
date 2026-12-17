import type { Etat } from './domaine/types'

const MAGASIN = 'etat'

function ouvrir(): Promise<IDBDatabase> {
  return new Promise((ok, ko) => {
    const r = indexedDB.open('mes-comptes', 1)
    r.onupgradeneeded = () => r.result.createObjectStore(MAGASIN)
    r.onsuccess = () => ok(r.result)
    r.onerror = () => ko(r.error)
  })
}

export async function charger(): Promise<Etat | undefined> {
  const base = await ouvrir()
  return new Promise((ok, ko) => {
    const r = base.transaction(MAGASIN).objectStore(MAGASIN).get('courant')
    r.onsuccess = () => ok(r.result as Etat | undefined)
    r.onerror = () => ko(r.error)
  })
}

export async function enregistrer(etat: Etat): Promise<void> {
  const base = await ouvrir()
  return new Promise((ok, ko) => {
    const t = base.transaction(MAGASIN, 'readwrite')
    t.objectStore(MAGASIN).put(etat, 'courant')
    t.oncomplete = () => ok()
    t.onerror = t.onabort = () => ko(t.error)
  })
}
