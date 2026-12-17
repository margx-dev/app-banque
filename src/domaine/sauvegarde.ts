import type { Etat } from './types'

export const exporter = (etat: Etat): string => JSON.stringify(etat)

type Objet = Record<string, unknown>
const objet = (v: unknown): v is Objet => typeof v === 'object' && v !== null && !Array.isArray(v)
const texte = (v: unknown) => typeof v === 'string'
const entier = (v: unknown) => Number.isSafeInteger(v)
const liste = (v: unknown, test: (x: Objet) => boolean) =>
  Array.isArray(v) && v.every((x) => objet(x) && test(x))

const estCompte = (v: unknown) => v === 'courant' || v === 'epargne'
const estCommun = (o: Objet) =>
  texte(o.id) && texte(o.libelle) && entier(o.montant) && estCompte(o.compte) &&
  ['depense', 'revenu', 'virement'].includes(o.type as string)

export function importer(contenu: string): Etat {
  const e: unknown = JSON.parse(contenu)
  const valide =
    objet(e) && e.version === 1 && objet(e.comptes) && objet(e.soldesBanque) &&
    [e.comptes.courant, e.comptes.epargne].every(
      (c) => objet(c) && texte(c.nom) && entier(c.soldeDepart) && texte(c.dateDepart),
    ) &&
    liste(e.operations, (o) => estCommun(o) && /^\d{4}-\d{2}-\d{2}$/.test(String(o.date)) && Array.isArray(o.pointee)) &&
    liste(e.modeles, (m) => estCommun(m) && entier(m.jour) && /^\d{4}-\d{2}$/.test(String(m.debut))) &&
    Array.isArray(e.categories) && e.categories.every(texte) &&
    (e.projets === undefined ||
      liste(e.projets, (p) => texte(p.id) && texte(p.nom) && entier(p.objectif) && entier(p.dejaEpargne)))
  if (!valide) throw new Error("Ce fichier n'est pas une sauvegarde de Mes comptes.")
  return { projets: [], ...(e as object) } as unknown as Etat
}
