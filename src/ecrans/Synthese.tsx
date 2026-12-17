import { useState } from 'react'
import { placerBarres } from '../domaine/barres'
import { comparerAuMoisPrecedent, depensesParCategorie, resteADepenser } from '../domaine/calculs'
import { moisDe, moisPrecedent, moisSuivant, nomDuMois } from '../domaine/dates'
import { formaterMontant } from '../domaine/montant'
import type { Etat, Operation } from '../domaine/types'
import { Ligne } from './commun'

/** La couleur suit la catégorie, pas son rang. L'ordre des parts est celui de la palette validée. */
const COULEURS: Record<string, number> = {
  Logement: 1, Restaurant: 2, Transport: 3, Courses: 4, 'Santé': 5, 'Compte joint': 6, Loisirs: 7,
  Essence: 3, 'Vêtements': 5, Restaurants: 2,
}
const AUTRE = 9

interface Props {
  etat: Etat
  jour: string
  ouvrir: (o: Operation) => void
}

export function Synthese({ etat, jour, ouvrir }: Props) {
  const [mois, setMois] = useState(moisDe(jour))
  const [choisie, setChoisie] = useState<string>()
  const postes = depensesParCategorie(etat, mois)
  const total = postes.reduce((s, p) => s + p.montant, 0)
  const bilan = resteADepenser(etat, mois)
  const depensesCourant = bilan.chargesFixes + bilan.depenses
  const comparaison = comparerAuMoisPrecedent(etat, mois)
  const nomAvant = nomDuMois(moisPrecedent(mois))
  const selection = postes.find((p) => p.categorie === choisie)

  // La première catégorie créée par l'utilisateur prend la 8e couleur, les autres le gris.
  const perso = etat.categories.find((c) => !(c in COULEURS) && c !== 'Divers')
  const slot = (c: string) => COULEURS[c] ?? (c === perso ? 8 : AUTRE)
  const couleur = (c: string) => `var(--s${slot(c)})`

  let debut = 0
  const parts = [...postes]
    .sort((a, b) => slot(a.categorie) - slot(b.categorie))
    .map((p) => {
      const taille = (p.montant / total) * 100
      const part = { ...p, taille, debut }
      debut += taille
      return part
    })

  const aller = (m: string) => {
    setMois(m)
    setChoisie(undefined)
  }
  const basculer = (c: string) => setChoisie(c === choisie ? undefined : c)

  return (
    <>
      <h1>Synthèse</h1>
      <div className="mois">
        <button aria-label="Mois précédent" onClick={() => aller(moisPrecedent(mois))}>‹</button>
        <strong>{nomDuMois(mois)}</strong>
        <button aria-label="Mois suivant" disabled={mois >= moisDe(jour)}
          onClick={() => aller(moisSuivant(mois))}>›</button>
      </div>

      <section className="carte comparaison">
        {comparaison === null ? <p>Pas encore de données pour {nomAvant} à comparer.</p> : (
          <>
            <Graphiques mois={mois} {...comparaison} />
            <p>
              {comparaison.ecartDepenses === 0 ? `Autant de dépenses qu’en ${nomAvant}.` : (
                <>
                  <strong className={comparaison.ecartDepenses > 0 ? 'negatif' : 'juste'}>
                    {formaterMontant(Math.abs(comparaison.ecartDepenses))}
                  </strong>
                  {comparaison.ecartDepenses > 0 ? ' de dépenses en plus' : ' de dépenses en moins'} qu’en {nomAvant}.
                </>
              )}
            </p>
          </>
        )}
      </section>

      {total === 0 ? <p>Aucune dépense ce mois-là.</p> : (
        <>
          <div className="camembert">
            <svg viewBox="0 0 42 42" role="img" aria-label="Répartition des dépenses par catégorie">
              {parts.map((p) => (
                <circle key={p.categorie} cx="21" cy="21" r="16" pathLength="100" fill="none"
                  stroke={couleur(p.categorie)} strokeWidth="9" transform="rotate(-90 21 21)"
                  strokeDasharray={parts.length > 1 ? `${Math.max(p.taille - 0.6, 0.3)} 100` : undefined}
                  strokeDashoffset={-p.debut}
                  opacity={selection && selection.categorie !== p.categorie ? 0.3 : 1}
                  onClick={() => basculer(p.categorie)}>
                  <title>{`${p.categorie} : ${formaterMontant(p.montant)}`}</title>
                </circle>
              ))}
            </svg>
            <div>
              <small>{selection?.categorie ?? 'Dépenses'}</small>
              <strong>{formaterMontant(selection?.montant ?? total)}</strong>
            </div>
          </div>
          <section className="legende">
            {postes.map((p) => (
              <button key={p.categorie} aria-pressed={p.categorie === choisie} onClick={() => basculer(p.categorie)}>
                <i style={{ background: couleur(p.categorie) }} />
                <span className="libelle">{p.categorie}</span>
                <small>{Math.round((p.montant / total) * 100)} %</small>
                <span className="montant">{formaterMontant(p.montant)}</span>
              </button>
            ))}
          </section>
          {selection && (
            <section className="carte liste">
              {etat.operations
                .filter((o) => o.type === 'depense' && moisDe(o.date) === mois
                  && (o.categorie ?? 'Divers') === selection.categorie)
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((o) => <Ligne key={o.id} o={o} compte={o.compte} ouvrir={() => ouvrir(o)} />)}
            </section>
          )}
        </>
      )}

      <h2>Bilan du mois</h2>
      <section className="carte">
        <dl>
          <dt>Revenus</dt><dd>{formaterMontant(bilan.revenus)}</dd>
          <dt>Dépenses</dt><dd>{formaterMontant(-depensesCourant)}</dd>
          <dt>Vers épargne</dt><dd>{formaterMontant(-bilan.epargne)}</dd>
          <dt>Reste</dt><dd className={bilan.reste < 0 ? 'negatif' : 'juste'}>{formaterMontant(bilan.reste)}</dd>
        </dl>
        {total > depensesCourant && (
          <p className="note">
            {formaterMontant(total - depensesCourant)} payés par l’épargne : visibles ci-dessus, sans effet sur ce reste.
          </p>
        )}
      </section>
    </>
  )
}

const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const moisCourt = (m: string) => new Date(`${m}-01T12:00:00`).toLocaleDateString('fr-FR', { month: 'short' })

interface Barre {
  mois: string
  valeur: number
  couleur: string
}

function Graphiques(c: { mois: string } & NonNullable<ReturnType<typeof comparerAuMoisPrecedent>>) {
  const avant = moisPrecedent(c.mois)
  const teinte = (v: number) => (v < 0 ? 'var(--moins)' : 'var(--plus)')
  const depenses: Barre[] = [
    { mois: avant, valeur: c.depensesPrecedentes, couleur: 'var(--s9)' },
    { mois: c.mois, valeur: c.depenses, couleur: 'var(--accent)' },
  ]
  const soldes: Barre[] = [
    { mois: avant, valeur: c.soldePrecedent, couleur: teinte(c.soldePrecedent) },
    { mois: c.mois, valeur: c.solde, couleur: teinte(c.solde) },
  ]
  const place = placerBarres([...depenses, ...soldes].map((b) => b.valeur))
  return (
    <div className="graphiques">
      <Barres titre="Dépenses" barres={depenses} zero={place.zero} positions={place.barres.slice(0, 2)} />
      <Barres titre="Solde" barres={soldes} zero={place.zero} positions={place.barres.slice(2)} />
    </div>
  )
}

interface PropsBarres {
  titre: string
  barres: Barre[]
  zero: number
  positions: ReturnType<typeof placerBarres>['barres']
}

function Barres({ titre, barres, zero, positions }: PropsBarres) {
  return (
    <figure>
      <figcaption>{titre}</figcaption>
      <div className="trace">
        <i className="zero" style={{ bottom: `${zero}%` }} />
        {barres.map((b, i) => {
          const { bas, hauteur } = positions[i]
          const negatif = b.valeur < 0
          return (
            <div key={b.mois} className="colonne">
              <span className={negatif ? 'barre-mois negative' : 'barre-mois'}
                style={{ bottom: `${bas}%`, height: `${hauteur}%`, background: b.couleur }} />
              <span className="valeur"
                style={negatif ? { top: `${100 - bas}%` } : { bottom: `${bas + hauteur}%` }}>
                {euros.format(b.valeur / 100)}
              </span>
            </div>
          )
        })}
      </div>
      <div className="noms">{barres.map((b) => <span key={b.mois}>{moisCourt(b.mois)}</span>)}</div>
    </figure>
  )
}
