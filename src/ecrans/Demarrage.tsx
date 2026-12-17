import { useState } from 'react'
import type { Modifier } from '../App'
import { lireMontant } from '../domaine/montant'
import { ChampSolde } from './commun'

export function Demarrage({ modifier, jour }: { modifier: Modifier; jour: string }) {
  const [courant, setCourant] = useState('')
  const [epargne, setEpargne] = useState('')
  const c = lireMontant(courant)
  const e = lireMontant(epargne || '0')

  return (
    <main>
      <h1>Bienvenue</h1>
      <p>Indiquez le solde actuel de vos comptes, tel que votre banque l'affiche aujourd'hui.</p>
      <ChampSolde nom="Compte courant" valeur={courant} changer={setCourant} />
      <ChampSolde nom="Épargne" valeur={epargne} changer={setEpargne} />
      <button className="principal" disabled={c === null || e === null}
        onClick={() => modifier((etat) => ({
          ...etat,
          configure: true,
          comptes: {
            courant: { ...etat.comptes.courant, soldeDepart: c!, dateDepart: jour },
            epargne: { ...etat.comptes.epargne, soldeDepart: e!, dateDepart: jour },
          },
        }))}>
        Commencer
      </button>
    </main>
  )
}
