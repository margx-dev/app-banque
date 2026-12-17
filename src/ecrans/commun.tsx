import { effet } from '../domaine/calculs'
import { jourCourt } from '../domaine/dates'
import { formaterMontant } from '../domaine/montant'
import type { CompteId, Etat, Operation } from '../domaine/types'

export function titre(o: Operation) {
  if (o.libelle) return o.libelle
  if (o.type === 'virement') return o.compte === 'courant' ? 'Vers épargne' : 'Depuis épargne'
  return o.categorie ?? (o.type === 'revenu' ? 'Revenu' : 'Dépense')
}

const ICONES: Record<string, [string, string]> = {
  Courses: ['🛒', '#ffd66b'],
  Logement: ['🏠', '#b9d6f7'],
  Transport: ['🚗', '#a8e8da'],
  Loisirs: ['🎬', '#d9c2ff'],
  Restaurant: ['🍽️', '#fcc9ab'],
  'Santé': ['💊', '#ffb8d2'],
  'Compte joint': ['🤝', '#c5e88f'],
  Divers: ['🧾', '#d8d8e6'],
  Essence: ['⛽', '#a8e8da'],
  'Vêtements': ['👕', '#ffb8d2'],
  Restaurants: ['🍽️', '#fcc9ab'],
}

export function Pastille({ o }: { o: Operation }) {
  const [icone, couleur] =
    o.type === 'virement' ? ['🐷', '#9fe0c4']
    : o.type === 'revenu' ? ['💼', '#a9c8ff']
    : ICONES[o.categorie ?? ''] ?? ['🏷️', '#d8d8e6']
  return <span className="pastille" style={{ background: couleur }} aria-hidden="true">{icone}</span>
}

export function Ligne({ o, compte, ouvrir }: { o: Operation; compte: CompteId; ouvrir: () => void }) {
  const montant = effet(o, compte)
  return (
    <button className="ligne" onClick={ouvrir}>
      <Pastille o={o} />
      <span className="libelle">
        {titre(o)}
        <small>{jourCourt(o.date)}</small>
      </span>
      <span className={montant > 0 ? 'montant plus' : 'montant'}>{formaterMontant(montant)}</span>
    </button>
  )
}

export function Choix<T extends string>(p: { valeur: T; options: [T, string][]; choisir: (v: T) => void }) {
  return (
    <div className="choix">
      {p.options.map(([v, nom]) => (
        <button key={v} aria-pressed={p.valeur === v} onClick={() => p.choisir(v)}>{nom}</button>
      ))}
    </div>
  )
}

export const choixComptes = (etat: Etat): [CompteId, string][] =>
  [['courant', etat.comptes.courant.nom], ['epargne', etat.comptes.epargne.nom]]

/** Champ de solde : le clavier numérique de l'iPhone n'a pas de signe moins. */
export function ChampSolde(p: { nom: string; valeur: string; changer: (v: string) => void }) {
  const negatif = p.valeur.startsWith('-')
  return (
    <label className="champ">
      <span>{p.nom}</span>
      <span className="solde-saisi">
        <input inputMode="decimal" value={p.valeur} placeholder="0,00" onChange={(e) => p.changer(e.target.value)} />
        <button type="button" aria-label="Changer le signe"
          onClick={() => p.changer(negatif ? p.valeur.slice(1) : `-${p.valeur}`)}>±</button>
      </span>
    </label>
  )
}
