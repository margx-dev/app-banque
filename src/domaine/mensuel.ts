import { dateDansMois, moisSuivant } from './dates'
import type { Etat, Operation } from './types'

/** Crée les opérations mensuelles manquantes jusqu'au mois donné. */
export function genererMensuelles(etat: Etat, mois: string): Etat {
  const nouvelles: Operation[] = []
  const modeles = etat.modeles.map((m) => {
    let courant = m.genereJusqua ? moisSuivant(m.genereJusqua) : m.debut
    if (courant > mois) return m
    for (; courant <= mois; courant = moisSuivant(courant)) {
      nouvelles.push({
        id: `${m.id}-${courant}`,
        date: dateDansMois(courant, m.jour),
        montant: m.montant,
        type: m.type,
        compte: m.compte,
        categorie: m.categorie,
        libelle: m.libelle,
        pointee: [],
        modeleId: m.id,
        projetId: m.projetId,
      })
    }
    return { ...m, genereJusqua: mois }
  })
  if (nouvelles.length === 0) return etat
  return { ...etat, modeles, operations: [...etat.operations, ...nouvelles] }
}
