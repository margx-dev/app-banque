import { useState, type ChangeEvent } from 'react'
import type { Modifier } from '../App'
import { dateDansMois, jourCourt, moisDe } from '../domaine/dates'
import { categorieParDefaut } from '../domaine/categories'
import { formaterMontant, lireMontant, texteMontant } from '../domaine/montant'
import { exporter, importer } from '../domaine/sauvegarde'
import type { CompteId, Etat, Modele, TypeOperation } from '../domaine/types'
import { ChampSolde, Choix, choixComptes } from './commun'

interface Props {
  etat: Etat
  jour: string
  modifier: Modifier
}

export function Reglages(props: Props) {
  return (
    <>
      <h1>Réglages</h1>
      <Mensuelles {...props} />
      <Categories {...props} />
      <Soldes {...props} />
      <Sauvegarde {...props} />
    </>
  )
}

const nomModele = (m: Modele) =>
  m.libelle || (m.type === 'virement' ? 'Virement' : m.categorie ?? 'Revenu')

function Mensuelles({ etat, jour, modifier }: Props) {
  /** null : nouveau ; undefined : formulaire fermé. */
  const [edite, setEdite] = useState<Modele | null>()
  return (
    <>
      <h2>Revenus et charges fixes</h2>
      <section className="carte liste">
        {etat.modeles.map((m) => (
          <button className="ligne" key={m.id} onClick={() => setEdite(m)}>
            <span className="date">le {m.jour}</span>
            <span className="libelle">{nomModele(m)}</span>
            <span className={m.type === 'revenu' ? 'montant plus' : 'montant'}>{formaterMontant(m.montant)}</span>
          </button>
        ))}
        {edite === undefined
          ? <button className="secondaire" onClick={() => setEdite(null)}>Ajouter</button>
          : <Formulaire key={edite?.id ?? 'nouveau'} etat={etat} jour={jour} modifier={modifier}
              modele={edite} fermer={() => setEdite(undefined)} />}
      </section>
    </>
  )
}

function Formulaire({ etat, jour, modifier, modele, fermer }: Props & { modele: Modele | null; fermer: () => void }) {
  const [type, setType] = useState<TypeOperation>(modele?.type ?? 'depense')
  const [compte, setCompte] = useState<CompteId>(modele?.compte ?? 'courant')
  const [libelle, setLibelle] = useState(modele?.libelle ?? '')
  const [texte, setTexte] = useState(modele ? texteMontant(modele.montant) : '')
  const [quantieme, setQuantieme] = useState(String(modele?.jour ?? 1))
  const [categorie, setCategorie] = useState(modele?.categorie ?? categorieParDefaut(etat.categories))
  const [projetId, setProjetId] = useState(modele?.projetId ?? '')
  const montant = lireMontant(texte)
  const pourProjet = type === 'depense' || (type === 'virement' && compte === 'courant')
  const j = Number(quantieme)
  const valide = montant !== null && montant > 0 && Number.isInteger(j) && j >= 1 && j <= 31

  const valider = () => {
    const mois = moisDe(jour)
    const suivant: Modele = {
      ...modele,
      id: modele?.id ?? crypto.randomUUID(),
      debut: modele?.debut ?? mois,
      type,
      compte,
      libelle: libelle.trim(),
      montant: montant!,
      jour: j,
      categorie: type === 'depense' ? categorie : undefined,
      projetId: (pourProjet && projetId) || undefined,
    }
    modifier((e) => ({
      ...e,
      modeles: modele ? e.modeles.map((m) => (m.id === suivant.id ? suivant : m)) : [...e.modeles, suivant],
      // La correction vaut aussi pour le mois en cours, tant qu'il n'est pas pointé.
      operations: e.operations.map((o) =>
        o.modeleId === suivant.id && moisDe(o.date) === mois && o.pointee.length === 0
          ? { ...o, type, compte, montant: montant!, libelle: suivant.libelle,
              categorie: suivant.categorie, projetId: suivant.projetId, date: dateDansMois(mois, j) }
          : o),
    }))
    fermer()
  }

  const supprimer = () => {
    if (!confirm('Arrêter cette opération mensuelle ? Les opérations déjà créées sont conservées.')) return
    modifier((e) => ({ ...e, modeles: e.modeles.filter((m) => m.id !== modele!.id) }))
    fermer()
  }

  return (
    <div className="formulaire">
      <Choix<TypeOperation> valeur={type} choisir={setType}
        options={[['depense', 'Charge'], ['revenu', 'Revenu'], ['virement', 'Virement']]} />
      <p className="libelle-choix">{type === 'virement' ? 'Depuis' : 'Compte'}</p>
      <Choix valeur={compte} options={choixComptes(etat)} choisir={setCompte} />
      <label className="champ">
        <span>Libellé</span>
        <input value={libelle} placeholder="Loyer, salaire…" onChange={(e) => setLibelle(e.target.value)} />
      </label>
      <label className="champ">
        <span>Montant</span>
        <input inputMode="decimal" value={texte} placeholder="0,00" onChange={(e) => setTexte(e.target.value)} />
      </label>
      <label className="champ">
        <span>Jour du mois</span>
        <input inputMode="numeric" value={quantieme} onChange={(e) => setQuantieme(e.target.value)} />
      </label>
      {type === 'depense' && (
        <label className="champ">
          <span>Catégorie</span>
          <select value={categorie} onChange={(e) => setCategorie(e.target.value)}>
            {etat.categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
      )}
      {pourProjet && etat.projets.length > 0 && (
        <label className="champ">
          <span>Projet</span>
          <select value={projetId} onChange={(e) => setProjetId(e.target.value)}>
            <option value="">Aucun projet</option>
            {etat.projets.map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}
          </select>
        </label>
      )}
      <button className="principal" disabled={!valide} onClick={valider}>Enregistrer</button>
      <button className="secondaire" onClick={fermer}>Annuler</button>
      {modele && <button className="secondaire negatif" onClick={supprimer}>Supprimer</button>}
    </div>
  )
}

function Categories({ etat, modifier }: Props) {
  const [nom, setNom] = useState('')
  const ajouter = () => {
    const n = nom.trim()
    if (!n || etat.categories.includes(n)) return
    modifier((e) => ({ ...e, categories: [...e.categories, n] }))
    setNom('')
  }
  return (
    <>
      <h2>Catégories</h2>
      <section className="carte">
        <div className="categories">
          {etat.categories.map((c) => (
            <button key={c} aria-label={`Supprimer ${c}`} onClick={() => {
              if (confirm(`Supprimer la catégorie « ${c} » ?`)) {
                modifier((e) => ({ ...e, categories: e.categories.filter((x) => x !== c) }))
              }
            }}>{c} ✕</button>
          ))}
        </div>
        <div className="ajout">
          <input value={nom} placeholder="Nouvelle catégorie" onChange={(e) => setNom(e.target.value)} />
          <button className="secondaire" onClick={ajouter}>Ajouter</button>
        </div>
      </section>
    </>
  )
}

function Soldes({ etat, modifier }: Props) {
  return (
    <>
      <h2>Soldes de départ</h2>
      <section className="carte">
        {choixComptes(etat).map(([id]) => <Solde key={id} id={id} etat={etat} modifier={modifier} />)}
      </section>
    </>
  )
}

function Solde({ id, etat, modifier }: { id: CompteId; etat: Etat; modifier: Modifier }) {
  const compte = etat.comptes[id]
  const [texte, setTexte] = useState(texteMontant(compte.soldeDepart))
  const changer = (v: string) => {
    setTexte(v)
    const montant = lireMontant(v)
    if (montant === null) return
    modifier((e) => ({ ...e, comptes: { ...e.comptes, [id]: { ...e.comptes[id], soldeDepart: montant } } }))
  }
  return <ChampSolde nom={`${compte.nom} au ${jourCourt(compte.dateDepart)}`} valeur={texte} changer={changer} />
}

function Sauvegarde({ etat, jour, modifier }: Props) {
  const [message, setMessage] = useState('')
  const noter = () => modifier((e) => ({ ...e, derniereSauvegarde: jour }))

  const exporterFichier = async () => {
    const fichier = new File([exporter(etat)], `mes-comptes-${jour}.txt`, { type: 'text/plain' })
    if (navigator.canShare?.({ files: [fichier] })) {
      try {
        await navigator.share({ files: [fichier] })
        noter()
      } catch (erreur) {
        if ((erreur as Error).name !== 'AbortError') setMessage("L'export a échoué.")
      }
      return
    }
    const lien = document.createElement('a')
    lien.href = URL.createObjectURL(fichier)
    lien.download = fichier.name
    lien.click()
    URL.revokeObjectURL(lien.href)
    noter()
  }

  const restaurer = async (evenement: ChangeEvent<HTMLInputElement>) => {
    const champ = evenement.target
    const fichier = champ.files?.[0]
    if (!fichier) return
    try {
      const lu = importer(await fichier.text())
      if (confirm('Remplacer toutes les données actuelles par cette sauvegarde ?')) {
        modifier(() => lu)
        setMessage('Sauvegarde restaurée. Changez d’onglet pour la voir.')
      }
    } catch {
      setMessage("Ce fichier n'est pas une sauvegarde valide. Rien n'a été modifié.")
    }
    champ.value = ''
  }

  return (
    <>
      <h2>Sauvegarde</h2>
      <section className="carte">
        <p>Vos données ne sont que sur ce téléphone. Gardez une copie, par exemple dans iCloud Drive.</p>
        <button className="principal" onClick={exporterFichier}>Exporter une sauvegarde</button>
        <label className="secondaire">
          Restaurer une sauvegarde
          <input type="file" accept=".txt,.json" hidden onChange={restaurer} />
        </label>
        {message && <p role="status">{message}</p>}
      </section>
    </>
  )
}
