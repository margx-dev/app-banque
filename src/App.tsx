import { useCallback, useEffect, useRef, useState } from 'react'
import { actualiserCategories } from './domaine/categories'
import { aujourdhui, moisDe } from './domaine/dates'
import { genererMensuelles } from './domaine/mensuel'
import { etatInitial, type Etat, type Operation } from './domaine/types'
import { charger, enregistrer } from './stockage'
import { Accueil } from './ecrans/Accueil'
import { Demarrage } from './ecrans/Demarrage'
import { Pointage } from './ecrans/Pointage'
import { Projets } from './ecrans/Projets'
import { Reglages } from './ecrans/Reglages'
import { Saisie } from './ecrans/Saisie'
import { Synthese } from './ecrans/Synthese'

export type Modifier = (changer: (e: Etat) => Etat) => void
type Onglet = 'accueil' | 'synthese' | 'projets' | 'pointage' | 'reglages'

export function App() {
  const [etat, setEtat] = useState<Etat>()
  const [jour, setJour] = useState(aujourdhui)
  const [onglet, setOnglet] = useState<Onglet>('accueil')
  /** null : nouvelle opération ; undefined : saisie fermée. */
  const [saisie, setSaisie] = useState<Operation | null>()
  const [erreur, setErreur] = useState('')
  const charge = useRef(false)

  useEffect(() => {
    charger().then(
      (lu) => {
        charge.current = true
        setEtat(actualiserCategories({ ...etatInitial(aujourdhui()), ...lu }))
        navigator.storage?.persist?.()
      },
      // Ne surtout pas repartir d'un état vide : il écraserait les données.
      () => setErreur("Impossible de lire vos données. Fermez l'application puis rouvrez-la."),
    )
    // L'application reste en mémoire sur iPhone : la date peut changer.
    const revenir = () => setJour(aujourdhui())
    document.addEventListener('visibilitychange', revenir)
    return () => document.removeEventListener('visibilitychange', revenir)
  }, [])

  useEffect(() => {
    if (!etat || !charge.current) return
    const complet = genererMensuelles(etat, moisDe(jour))
    if (complet !== etat) return setEtat(complet)
    enregistrer(etat).then(
      () => setErreur(''),
      () => setErreur("L'enregistrement a échoué. Exportez une sauvegarde dans les réglages."),
    )
  }, [etat, jour])

  const modifier: Modifier = useCallback((changer) => setEtat((e) => e && changer(e)), [])

  if (!etat) return <main>{erreur && <p className="alerte">{erreur}</p>}</main>
  if (!etat.configure) return <Demarrage modifier={modifier} jour={jour} />

  const commun = { etat, modifier, jour }
  return (
    <>
      <main>
        {erreur && <p className="alerte" role="alert">{erreur}</p>}
        {onglet === 'accueil' && <Accueil {...commun} ouvrir={setSaisie} allerAuxReglages={() => setOnglet('reglages')} />}
        {onglet === 'synthese' && <Synthese {...commun} ouvrir={setSaisie} />}
        {onglet === 'projets' && <Projets {...commun} ouvrir={setSaisie} />}
        {onglet === 'pointage' && <Pointage {...commun} ouvrir={setSaisie} />}
        {onglet === 'reglages' && <Reglages {...commun} />}
      </main>
      {onglet !== 'reglages' && (
        <button className="ajouter" aria-label="Nouvelle opération" onClick={() => setSaisie(null)}>+</button>
      )}
      <nav>
        {([['accueil', 'Accueil'], ['synthese', 'Synthèse'], ['projets', 'Projets'], ['pointage', 'Pointage'], ['reglages', 'Réglages']] as const).map(([id, nom]) => (
          <button key={id} aria-current={onglet === id} onClick={() => setOnglet(id)}>{nom}</button>
        ))}
      </nav>
      {saisie !== undefined && <Saisie {...commun} operation={saisie} fermer={() => setSaisie(undefined)} />}
    </>
  )
}
