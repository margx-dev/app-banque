import { useState } from 'react'
import type { Modifier } from '../App'
import { basculerPointage, operationsAPointer, soldePointe } from '../domaine/calculs'
import { moisDe } from '../domaine/dates'
import { formaterMontant, lireMontant, texteMontant } from '../domaine/montant'
import type { CompteId, Etat, Operation } from '../domaine/types'
import { ChampSolde, Choix, Ligne, choixComptes, titre } from './commun'

interface Props {
  etat: Etat
  jour: string
  modifier: Modifier
  ouvrir: (o: Operation) => void
}

export function Pointage(props: Props) {
  const [compte, setCompte] = useState<CompteId>('courant')
  return (
    <>
      <h1>Pointage</h1>
      <Choix valeur={compte} options={choixComptes(props.etat)} choisir={setCompte} />
      <Compte key={compte} compte={compte} {...props} />
    </>
  )
}

function Compte({ etat, jour, modifier, ouvrir, compte }: Props & { compte: CompteId }) {
  const enregistre = etat.soldesBanque[compte]
  const [saisi, setSaisi] = useState(enregistre === undefined ? '' : texteMontant(enregistre))
  const banque = lireMontant(saisi)
  const pointe = soldePointe(etat, compte)
  const ecart = banque === null ? null : banque - pointe
  const operations = operationsAPointer(etat, compte, moisDe(jour))

  const changerSolde = (texte: string) => {
    setSaisi(texte)
    const montant = lireMontant(texte)
    modifier((e) => ({ ...e, soldesBanque: { ...e.soldesBanque, [compte]: montant ?? undefined } }))
  }
  const cocher = (o: Operation) =>
    modifier((e) => ({
      ...e,
      operations: e.operations.map((x) => (x.id === o.id ? basculerPointage(x, compte) : x)),
    }))

  return (
    <>
      <section className="carte bilan">
        <ChampSolde nom="Solde à la banque" valeur={saisi} changer={changerSolde} />
        <dl>
          <dt>Solde pointé</dt><dd>{formaterMontant(pointe)}</dd>
          <dt>Écart</dt>
          <dd className={ecart === null ? '' : ecart === 0 ? 'juste' : 'negatif'}>
            {ecart === null ? '—' : ecart === 0 ? 'Comptes justes ✓' : formaterMontant(ecart)}
          </dd>
        </dl>
      </section>
      <section className="carte liste">
        {operations.length === 0 && <p>Rien à pointer.</p>}
        {operations.map((o) => (
          <div className="a-pointer" key={o.id}>
            <input type="checkbox" aria-label={`Pointer ${titre(o)}`}
              checked={o.pointee.includes(compte)} onChange={() => cocher(o)} />
            <Ligne o={o} compte={compte} ouvrir={() => ouvrir(o)} />
          </div>
        ))}
      </section>
    </>
  )
}
