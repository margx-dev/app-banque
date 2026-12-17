import { useState } from 'react'
import type { Modifier } from '../App'
import { categorieParDefaut } from '../domaine/categories'
import { formaterMontant, lireMontant, texteMontant } from '../domaine/montant'
import type { CompteId, Etat, Operation, TypeOperation } from '../domaine/types'
import { Choix, choixComptes } from './commun'

interface Props {
  etat: Etat
  jour: string
  modifier: Modifier
  operation: Operation | null
  fermer: () => void
}

const TOUCHES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫']

export function Saisie({ etat, jour, modifier, operation, fermer }: Props) {
  const [type, setType] = useState<TypeOperation>(operation?.type ?? 'depense')
  const [texte, setTexte] = useState(operation ? texteMontant(operation.montant) : '')
  const [compte, setCompte] = useState<CompteId>(operation?.compte ?? 'courant')
  const [categorie, setCategorie] = useState(operation?.categorie ?? categorieParDefaut(etat.categories))
  const [libelle, setLibelle] = useState(operation?.libelle ?? '')
  const [date, setDate] = useState(operation?.date ?? jour)
  const [projetId, setProjetId] = useState(operation?.projetId ?? '')
  const montant = lireMontant(texte)
  const pourProjet = type === 'depense' || (type === 'virement' && compte === 'courant')

  const taper = (t: string) =>
    setTexte((avant) => {
      if (t === '⌫') return avant.slice(0, -1)
      const apres = t === ',' && avant === '' ? '0,' : avant + t
      return apres.length <= 10 && lireMontant(apres) !== null ? apres : avant
    })

  const valider = () => {
    const memeSens = operation?.type === type && operation.compte === compte
    const nouvelle: Operation = {
      ...operation,
      id: operation?.id ?? crypto.randomUUID(),
      date,
      montant: montant!,
      type,
      compte,
      categorie: type === 'depense' ? categorie : undefined,
      libelle: libelle.trim(),
      pointee: memeSens ? operation.pointee : [],
      projetId: (pourProjet && projetId) || undefined,
    }
    modifier((e) => ({
      ...e,
      operations: operation
        ? e.operations.map((o) => (o.id === nouvelle.id ? nouvelle : o))
        : [...e.operations, nouvelle],
    }))
    fermer()
  }

  const supprimer = () => {
    if (!confirm('Supprimer cette opération ?')) return
    modifier((e) => ({ ...e, operations: e.operations.filter((o) => o.id !== operation!.id) }))
    fermer()
  }

  return (
    <div className="saisie" role="dialog" aria-modal="true">
      <header>
        <button onClick={fermer}>Annuler</button>
        {pourProjet && etat.projets.length > 0 && (
          <select className="choix-projet" aria-label="Projet" value={projetId} onChange={(e) => setProjetId(e.target.value)}>
            <option value="">Aucun projet</option>
            {etat.projets.map((p) => <option key={p.id} value={p.id}>Projet : {p.nom}</option>)}
          </select>
        )}
        {operation && <button className="negatif" onClick={supprimer}>Supprimer</button>}
      </header>
      <Choix<TypeOperation> valeur={type} choisir={setType}
        options={[['depense', 'Dépense'], ['revenu', 'Revenu'], ['virement', 'Virement']]} />
      <output>{texte || '0'} €</output>
      <p className="libelle-choix">{type === 'virement' ? 'Depuis' : 'Compte'}</p>
      <Choix valeur={compte} options={choixComptes(etat)} choisir={setCompte} />
      {type === 'depense' && (
        <div className="categories">
          {etat.categories.map((c) => (
            <button key={c} aria-pressed={c === categorie} onClick={() => setCategorie(c)}>{c}</button>
          ))}
        </div>
      )}
      <div className="details">
        <input placeholder="Libellé (facultatif)" value={libelle} onChange={(e) => setLibelle(e.target.value)} />
        <input type="date" aria-label="Date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="clavier">
        {TOUCHES.map((t) => <button key={t} onClick={() => taper(t)}>{t}</button>)}
      </div>
      <button className="principal" disabled={!montant || !date} onClick={valider}>
        Enregistrer{montant ? ` ${formaterMontant(montant)}` : ''}
      </button>
    </div>
  )
}
