import { useState } from 'react'
import { partRestante, resteADepenser, solde } from '../domaine/calculs'
import { moisDe, nomDuMois } from '../domaine/dates'
import { formaterMontant } from '../domaine/montant'
import type { Etat, Operation } from '../domaine/types'
import { Ligne } from './commun'

interface Props {
  etat: Etat
  jour: string
  ouvrir: (o: Operation) => void
  allerAuxReglages: () => void
}

const TRENTE_JOURS = 30 * 24 * 3600 * 1000

export function Accueil({ etat, jour, ouvrir, allerAuxReglages }: Props) {
  const mois = moisDe(jour)
  const r = resteADepenser(etat, mois)
  const part = partRestante(r.reste, r.revenus)
  const [detail, setDetail] = useState(false)
  const duMois = etat.operations
    .filter((o) => moisDe(o.date) === mois)
    .sort((a, b) => b.date.localeCompare(a.date))
  const depuis = etat.derniereSauvegarde ?? etat.comptes.courant.dateDepart
  const aSauvegarder = etat.operations.length > 0 && Date.parse(jour) - Date.parse(depuis) > TRENTE_JOURS

  return (
    <>
      <button className={r.reste < 0 ? 'tete depasse' : 'tete'} aria-expanded={detail}
        onClick={() => setDetail(!detail)}>
        <span>Il me reste en {nomDuMois(mois)}</span>
        <strong>{formaterMontant(r.reste)}</strong>
        {part !== null && <span className="jauge"><i style={{ width: `${part}%` }} /></span>}
        <small>
          {r.reste < 0 ? 'Budget du mois dépassé'
            : part === null ? 'Ajoutez vos revenus dans les réglages'
            : `${part} % de vos revenus encore disponibles`}
          {detail ? ' ▴' : ' ▾'}
        </small>
      </button>
      {detail && (
        <section className="carte">
          <dl>
            <dt>Revenus</dt><dd>{formaterMontant(r.revenus)}</dd>
            <dt>Charges fixes</dt><dd>{formaterMontant(-r.chargesFixes)}</dd>
            <dt>Dépenses</dt><dd>{formaterMontant(-r.depenses)}</dd>
            <dt>Vers épargne</dt><dd>{formaterMontant(-r.epargne)}</dd>
          </dl>
        </section>
      )}
      {aSauvegarder && (
        <button className="alerte" onClick={allerAuxReglages}>
          Pas de sauvegarde depuis plus de 30 jours. En faire une
        </button>
      )}
      <div className="duo">
        {(['courant', 'epargne'] as const).map((id) => (
          <div key={id} className={id}>
            <small>{etat.comptes[id].nom}</small>
            {formaterMontant(solde(etat, id, jour))}
          </div>
        ))}
      </div>
      <h2>Ce mois-ci</h2>
      <section className="carte liste">
        {duMois.length === 0 && <p>Aucune opération. Touchez « + » pour en ajouter une.</p>}
        {duMois.map((o) => (
          <Ligne key={o.id} o={o} compte={o.type === 'virement' ? 'courant' : o.compte} ouvrir={() => ouvrir(o)} />
        ))}
      </section>
    </>
  )
}
