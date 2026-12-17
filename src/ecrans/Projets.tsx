import { useState } from 'react'
import type { Modifier } from '../App'
import { partRestante } from '../domaine/calculs'
import { moisDe, nomDuMois } from '../domaine/dates'
import { formaterMontant, lireMontant, texteMontant } from '../domaine/montant'
import { suivreProjet } from '../domaine/projets'
import type { Etat, Operation, Projet } from '../domaine/types'
import { Ligne } from './commun'

interface Props {
  etat: Etat
  jour: string
  modifier: Modifier
  ouvrir: (o: Operation) => void
}

export function Projets({ etat, jour, modifier, ouvrir }: Props) {
  /** null : nouveau ; undefined : formulaire fermé. */
  const [edite, setEdite] = useState<Projet | null>()
  if (edite !== undefined) {
    return <Formulaire projet={edite} modifier={modifier} fermer={() => setEdite(undefined)} />
  }
  return (
    <>
      <h1>Projets</h1>
      {etat.projets.length === 0 && <p>Vacances, voiture, maison : créez un projet pour suivre son budget.</p>}
      {etat.projets.map((p) => {
        const s = suivreProjet(etat, p, moisDe(jour))
        return (
          <section className="carte projet" key={p.id}>
            <header>
              <div>
                <h3>{p.nom}</h3>
                <small>
                  Budget {formaterMontant(p.objectif)}
                  {p.echeance && ` · ${nomDuMois(p.echeance)}`}
                </small>
              </div>
              <button onClick={() => setEdite(p)}>Modifier</button>
            </header>
            <div className="progression" role="img" aria-label="Part du budget mise de côté">
              <i style={{ width: `${partRestante(s.misDeCote, p.objectif) ?? 0}%` }} />
            </div>
            <dl>
              <dt>Mis de côté</dt><dd>{formaterMontant(s.misDeCote)}</dd>
              <dt>Dépensé</dt><dd>{formaterMontant(s.depense)}</dd>
              <dt>{s.reste < 0 ? 'Dépassement' : 'Reste sur le budget'}</dt>
              <dd className={s.reste < 0 ? 'negatif' : 'juste'}>{formaterMontant(Math.abs(s.reste))}</dd>
            </dl>
            {s.parMois !== null && <p>Il faut mettre {formaterMontant(s.parMois)} par mois.</p>}
            <div className="liste">
              {s.depenses.map((o) => <Ligne key={o.id} o={o} compte={o.compte} ouvrir={() => ouvrir(o)} />)}
            </div>
          </section>
        )
      })}
      <button className="principal" onClick={() => setEdite(null)}>Nouveau projet</button>
    </>
  )
}

function Formulaire({ projet, modifier, fermer }: { projet: Projet | null; modifier: Modifier; fermer: () => void }) {
  const [nom, setNom] = useState(projet?.nom ?? '')
  const [objectif, setObjectif] = useState(projet ? texteMontant(projet.objectif) : '')
  const [echeance, setEcheance] = useState(projet?.echeance ?? '')
  const [deja, setDeja] = useState(projet?.dejaEpargne ? texteMontant(projet.dejaEpargne) : '')
  const montant = lireMontant(objectif)
  const dejaEpargne = lireMontant(deja || '0')
  const valide = nom.trim() !== '' && montant !== null && montant > 0 && dejaEpargne !== null && dejaEpargne >= 0

  const valider = () => {
    const suivant: Projet = {
      id: projet?.id ?? crypto.randomUUID(),
      nom: nom.trim(),
      objectif: montant!,
      dejaEpargne: dejaEpargne!,
      echeance: echeance || undefined,
    }
    modifier((e) => ({
      ...e,
      projets: projet ? e.projets.map((p) => (p.id === suivant.id ? suivant : p)) : [...e.projets, suivant],
    }))
    fermer()
  }

  const supprimer = () => {
    if (!confirm('Supprimer ce projet ? Ses dépenses et virements sont conservés.')) return
    const detacher = <T extends { projetId?: string }>(x: T) =>
      x.projetId === projet!.id ? { ...x, projetId: undefined } : x
    modifier((e) => ({
      ...e,
      projets: e.projets.filter((p) => p.id !== projet!.id),
      operations: e.operations.map(detacher),
      modeles: e.modeles.map(detacher),
    }))
    fermer()
  }

  return (
    <>
      <h1>{projet ? 'Modifier le projet' : 'Nouveau projet'}</h1>
      <label className="champ">
        <span>Nom</span>
        <input value={nom} placeholder="Vacances, voiture…" onChange={(e) => setNom(e.target.value)} />
      </label>
      <label className="champ">
        <span>Budget visé</span>
        <input inputMode="decimal" value={objectif} placeholder="0,00" onChange={(e) => setObjectif(e.target.value)} />
      </label>
      <label className="champ">
        <span>Pour quel mois (facultatif)</span>
        <input type="month" value={echeance} onChange={(e) => setEcheance(e.target.value)} />
      </label>
      <label className="champ">
        <span>Déjà mis de côté (facultatif)</span>
        <input inputMode="decimal" value={deja} placeholder="0,00" onChange={(e) => setDeja(e.target.value)} />
      </label>
      <button className="principal" disabled={!valide} onClick={valider}>Enregistrer</button>
      <button className="secondaire" onClick={fermer}>Annuler</button>
      {projet && <button className="secondaire negatif" onClick={supprimer}>Supprimer</button>}
    </>
  )
}
