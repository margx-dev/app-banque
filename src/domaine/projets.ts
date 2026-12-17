import type { Etat, Projet } from './types'

const rang = (mois: string) => {
  const [a, m] = mois.split('-').map(Number)
  return a * 12 + m
}

export function suivreProjet(etat: Etat, projet: Projet, mois: string) {
  const liees = etat.operations.filter((o) => o.projetId === projet.id)
  // Ressortir l'argent de l'épargne pour le dépenser ne diminue pas ce qui a été réuni.
  const misDeCote = liees
    .filter((o) => o.type === 'virement' && o.compte === 'courant')
    .reduce((s, o) => s + o.montant, projet.dejaEpargne)
  const depenses = liees.filter((o) => o.type === 'depense').sort((a, b) => b.date.localeCompare(a.date))
  const depense = depenses.reduce((s, o) => s + o.montant, 0)
  const manque = projet.objectif - misDeCote
  const moisRestants = projet.echeance ? rang(projet.echeance) - rang(mois) + 1 : 0
  const parMois = manque > 0 && moisRestants > 0 ? Math.ceil(manque / moisRestants) : null
  return { misDeCote, depense, reste: projet.objectif - depense, parMois, depenses }
}
