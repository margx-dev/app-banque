import { moisDe, moisPrecedent } from './dates'
import type { CompteId, Etat, Operation } from './types'

/** Variation de l'opération sur le solde du compte, en centimes. */
export function effet(o: Operation, compte: CompteId): number {
  if (o.type === 'virement') return o.compte === compte ? -o.montant : o.montant
  if (o.compte !== compte) return 0
  return o.type === 'revenu' ? o.montant : -o.montant
}

export const concerne = (o: Operation, compte: CompteId) => o.type === 'virement' || o.compte === compte

/** Les opérations antérieures au solde de départ y sont déjà comprises. */
const depuisDepart = (etat: Etat, compte: CompteId) =>
  etat.operations.filter((o) => concerne(o, compte) && o.date >= etat.comptes[compte].dateDepart)

const total = (depart: number, ops: Operation[], compte: CompteId) =>
  ops.reduce((s, o) => s + effet(o, compte), depart)

export function solde(etat: Etat, compte: CompteId, jour: string): number {
  const ops = depuisDepart(etat, compte).filter((o) => o.date <= jour)
  return total(etat.comptes[compte].soldeDepart, ops, compte)
}

export function soldePointe(etat: Etat, compte: CompteId): number {
  const ops = depuisDepart(etat, compte).filter((o) => o.pointee.includes(compte))
  return total(etat.comptes[compte].soldeDepart, ops, compte)
}

/** Tout ce qui reste à pointer, plus ce qui est pointé et daté du mois. */
export function operationsAPointer(etat: Etat, compte: CompteId, mois: string): Operation[] {
  return depuisDepart(etat, compte)
    .filter((o) => !o.pointee.includes(compte) || moisDe(o.date) === mois)
    .sort((a, b) => a.date.localeCompare(b.date))
}

export function basculerPointage(o: Operation, compte: CompteId): Operation {
  const pointee = o.pointee.includes(compte)
    ? o.pointee.filter((c) => c !== compte)
    : [...o.pointee, compte]
  return { ...o, pointee }
}

export function resteADepenser(etat: Etat, mois: string) {
  let revenus = 0, chargesFixes = 0, depenses = 0, epargne = 0
  for (const o of etat.operations) {
    if (moisDe(o.date) !== mois) continue
    if (o.type === 'virement') epargne += o.compte === 'courant' ? o.montant : -o.montant
    else if (o.compte !== 'courant') continue
    else if (o.type === 'revenu') revenus += o.montant
    else if (o.modeleId) chargesFixes += o.montant
    else depenses += o.montant
  }
  return { revenus, chargesFixes, depenses, epargne, reste: revenus - chargesFixes - depenses - epargne }
}

/** Part des revenus encore disponible, en % entre 0 et 100 ; null sans revenus. */
export function partRestante(reste: number, revenus: number): number | null {
  if (revenus <= 0) return null
  return Math.min(100, Math.max(0, Math.round((reste / revenus) * 100)))
}

/** Toutes les dépenses du mois, quel que soit le compte, de la catégorie la plus lourde à la plus légère. */
export function depensesParCategorie(etat: Etat, mois: string) {
  const totaux = new Map<string, number>()
  for (const o of etat.operations) {
    if (o.type !== 'depense' || moisDe(o.date) !== mois) continue
    const categorie = o.categorie ?? 'Divers'
    totaux.set(categorie, (totaux.get(categorie) ?? 0) + o.montant)
  }
  return [...totaux]
    .map(([categorie, montant]) => ({ categorie, montant }))
    .sort((a, b) => b.montant - a.montant)
}

/** Null si le mois précédent ne contient aucune opération. */
export function comparerAuMoisPrecedent(etat: Etat, mois: string) {
  const avant = moisPrecedent(mois)
  if (!etat.operations.some((o) => moisDe(o.date) === avant)) return null
  const depenses = (m: string) => depensesParCategorie(etat, m).reduce((s, p) => s + p.montant, 0)
  return {
    solde: resteADepenser(etat, mois).reste,
    soldePrecedent: resteADepenser(etat, avant).reste,
    depenses: depenses(mois),
    depensesPrecedentes: depenses(avant),
    ecartDepenses: depenses(mois) - depenses(avant),
  }
}
