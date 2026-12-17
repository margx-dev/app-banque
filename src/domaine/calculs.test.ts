import { describe, expect, test } from 'vitest'
import { basculerPointage, comparerAuMoisPrecedent, depensesParCategorie, partRestante, resteADepenser, solde, soldePointe, operationsAPointer } from './calculs'
import { placerBarres } from './barres'
import { suivreProjet } from './projets'
import { actualiserCategories } from './categories'
import { genererMensuelles } from './mensuel'
import { lireMontant, formaterMontant } from './montant'
import { exporter, importer } from './sauvegarde'
import { etatInitial, type Etat, type Operation } from './types'

let n = 0
const op = (o: Partial<Operation>): Operation => ({
  id: `o${++n}`, date: '2026-12-10', montant: 1000, type: 'depense',
  compte: 'courant', libelle: '', pointee: [], ...o,
})

function etat(operations: Operation[] = []): Etat {
  const e = etatInitial('2026-12-01')
  e.comptes.courant.soldeDepart = 100000
  e.comptes.epargne.soldeDepart = 300000
  e.operations = operations
  return e
}

describe('reste à dépenser', () => {
  test('revenus - charges fixes - dépenses - virements nets vers l’épargne', () => {
    const e = etat([
      op({ type: 'revenu', montant: 220000 }),
      op({ montant: 95000, modeleId: 'loyer' }),
      op({ montant: 61000 }),
      op({ type: 'virement', montant: 15000 }),
      op({ type: 'virement', montant: 5000, compte: 'epargne' }),
    ])
    expect(resteADepenser(e, '2026-12')).toEqual({
      revenus: 220000, chargesFixes: 95000, depenses: 61000, epargne: 10000, reste: 54000,
    })
  })

  test('ignore les autres mois et les dépenses payées par l’épargne', () => {
    const e = etat([op({ date: '2026-11-30' }), op({ compte: 'epargne' })])
    expect(resteADepenser(e, '2026-12').reste).toBe(0)
  })
})

describe('soldes', () => {
  test('ne compte pas les opérations futures', () => {
    const e = etat([op({ date: '2026-12-10' }), op({ date: '2026-12-28' })])
    expect(solde(e, 'courant', '2026-12-17')).toBe(99000)
  })

  test('ne recompte pas une opération antérieure au solde de départ', () => {
    const e = etat([op({ date: '2026-11-30' })])
    expect(solde(e, 'courant', '2026-12-17')).toBe(100000)
  })

  test('un virement débite un compte et crédite l’autre', () => {
    const e = etat([op({ type: 'virement', montant: 2000 })])
    expect(solde(e, 'courant', '2026-12-17')).toBe(98000)
    expect(solde(e, 'epargne', '2026-12-17')).toBe(302000)
  })
})

describe('pointage', () => {
  test('le solde pointé ne compte que les opérations cochées', () => {
    const e = etat([op({ pointee: ['courant'] }), op({})])
    expect(soldePointe(e, 'courant')).toBe(99000)
  })

  test('un virement se pointe séparément sur chaque compte', () => {
    const v = basculerPointage(op({ type: 'virement' }), 'courant')
    const e = etat([v])
    expect(soldePointe(e, 'courant')).toBe(99000)
    expect(soldePointe(e, 'epargne')).toBe(300000)
    expect(basculerPointage(v, 'courant').pointee).toEqual([])
  })

  test('liste les non pointées anciennes et les pointées du mois', () => {
    const ancienne = op({ date: '2026-12-02' })
    const pointeeAncienne = op({ date: '2026-12-03', pointee: ['courant'] })
    const pointeeDuMois = op({ date: '2027-01-04', pointee: ['courant'] })
    const horsSolde = op({ date: '2026-11-20' })
    const e = etat([ancienne, pointeeAncienne, pointeeDuMois, horsSolde])
    expect(operationsAPointer(e, 'courant', '2027-01').map((o) => o.id))
      .toEqual([ancienne.id, pointeeDuMois.id])
  })
})

describe('opérations mensuelles', () => {
  const loyer = {
    id: 'loyer', type: 'depense' as const, montant: 70000, compte: 'courant' as const,
    libelle: 'Loyer', jour: 31, debut: '2026-12',
  }

  test('crée les mois manqués, en bornant le jour à la fin du mois', () => {
    const e = genererMensuelles({ ...etat(), modeles: [loyer] }, '2027-02')
    expect(e.operations.map((o) => o.date)).toEqual(['2026-12-31', '2027-01-31', '2027-02-28'])
  })

  test('ne crée pas de doublon et ne recrée pas une occurrence supprimée', () => {
    const une = genererMensuelles({ ...etat(), modeles: [loyer] }, '2026-12')
    const videe = { ...une, operations: [] }
    expect(genererMensuelles(videe, '2026-12').operations).toEqual([])
  })
})

describe('montants', () => {
  test.each([['12,5', 1250], ['12.05', 1205], ['1 200', 120000], ['-3', -300], ['0,1', 10]])(
    'lit %s', (texte, centimes) => expect(lireMontant(texte)).toBe(centimes),
  )
  test.each(['', 'abc', '1,234', ','])('refuse « %s »', (t) => expect(lireMontant(t)).toBeNull())
  test('formate en euros', () => {
    expect(formaterMontant(120050).replace(/\s/g, ' ')).toBe('1 200,50 €')
  })
})

describe('sauvegarde', () => {
  test('restaure exactement ce qui a été exporté', () => {
    const e = etat([op({})])
    expect(importer(exporter(e))).toEqual(e)
  })
  test.each(['pas du json', '{}', '{"version":1,"operations":[{"montant":"x"}]}'])(
    'refuse un fichier invalide : %s', (t) => expect(() => importer(t)).toThrow(),
  )
})

describe('jauge', () => {
  test.each([[133450, 220000, 61], [-5000, 220000, 0], [250000, 220000, 100]])(
    'reste %s sur %s de revenus : %s %%', (reste, revenus, part) =>
      expect(partRestante(reste, revenus)).toBe(part),
  )
  test('pas de jauge sans revenus', () => expect(partRestante(0, 0)).toBeNull())
})

describe('synthèse par catégorie', () => {
  test('additionne les dépenses du mois, charges fixes comprises, de la plus grosse à la plus petite', () => {
    const e = etat([
      op({ categorie: 'Courses', montant: 3000 }),
      op({ categorie: 'Logement', montant: 70000, modeleId: 'loyer' }),
      op({ categorie: 'Courses', montant: 2000 }),
      op({ type: 'revenu', montant: 220000 }),
      op({ type: 'virement', montant: 10000 }),
      op({ categorie: 'Courses', compte: 'epargne' }),
      op({ categorie: 'Courses', date: '2026-11-30' }),
    ])
    expect(depensesParCategorie(e, '2026-12')).toEqual([
      { categorie: 'Logement', montant: 70000 },
      { categorie: 'Courses', montant: 6000 },
    ])
  })
})

test('n’affiche pas de signe moins devant zéro', () => {
  expect(formaterMontant(-0).replace(/\s/g, ' ')).toBe('0,00 €')
})

describe('comparaison avec le mois précédent', () => {
  test('donne les deux soldes et l’écart de dépenses', () => {
    const e = etat([
      op({ date: '2026-12-05', type: 'revenu', montant: 200000 }),
      op({ date: '2026-12-06', montant: 150000 }),
      op({ date: '2027-01-05', type: 'revenu', montant: 200000 }),
      op({ date: '2027-01-06', montant: 230000, modeleId: 'loyer' }),
    ])
    expect(comparerAuMoisPrecedent(e, '2027-01')).toEqual({
      solde: -30000, soldePrecedent: 50000, ecartDepenses: 80000,
      depenses: 230000, depensesPrecedentes: 150000,
    })
  })

  test('rien à comparer si le mois précédent est vide', () => {
    expect(comparerAuMoisPrecedent(etat([op({})]), '2026-12')).toBeNull()
  })
})

describe('barres du graphique', () => {
  test('partent de zéro, à la même échelle', () => {
    expect(placerBarres([100, 50])).toEqual({ zero: 0, barres: [{ bas: 0, hauteur: 100 }, { bas: 0, hauteur: 50 }] })
  })
  test('une valeur négative descend sous la ligne zéro', () => {
    expect(placerBarres([300, -100])).toEqual({ zero: 25, barres: [{ bas: 25, hauteur: 75 }, { bas: 0, hauteur: 25 }] })
  })
  test('tout à zéro', () => {
    expect(placerBarres([0, 0])).toEqual({ zero: 0, barres: [{ bas: 0, hauteur: 0 }, { bas: 0, hauteur: 0 }] })
  })
})

describe('projets', () => {
  const vacances = { id: 'v', nom: 'Vacances', objectif: 150000, dejaEpargne: 20000 }

  test('suit ce qui est mis de côté et chaque dépense, des deux comptes', () => {
    const hotel = op({ date: '2027-07-12', montant: 90000, projetId: 'v' })
    const train = op({ date: '2027-07-01', montant: 10000, compte: 'epargne', projetId: 'v' })
    const e = etat([
      op({ type: 'virement', montant: 40000, projetId: 'v' }),
      op({ type: 'virement', montant: 90000, compte: 'epargne', projetId: 'v' }),
      hotel, train, op({ montant: 5000 }),
    ])
    expect(suivreProjet(e, vacances, '2026-12')).toEqual({
      misDeCote: 60000, depense: 100000, reste: 50000, parMois: null, depenses: [hotel, train],
    })
  })

  test('répartit ce qui manque sur les mois restants, échéance comprise', () => {
    const suivi = suivreProjet(etat(), { ...vacances, echeance: '2027-05' }, '2026-12')
    expect(suivi.parMois).toBe(21667)
  })

  test('un virement mensuel reste rattaché au projet', () => {
    const modele = { id: 'm', type: 'virement' as const, montant: 5000, compte: 'courant' as const,
      libelle: '', jour: 1, debut: '2026-12', projetId: 'v' }
    const e = genererMensuelles({ ...etat(), modeles: [modele] }, '2026-12')
    expect(e.operations[0].projetId).toBe('v')
  })

  test('une sauvegarde d’avant les projets reste lisible', () => {
    const { projets, ...ancienne } = etat([op({})])
    expect(importer(JSON.stringify(ancienne)).projets).toEqual(projets)
  })
})

describe('catégories proposées', () => {
  const liste = ['Compte joint', 'Essence', 'Courses', 'Vêtements', 'Restaurants']
  const anciennes = ['Courses', 'Logement', 'Transport', 'Loisirs', 'Restaurant', 'Santé', 'Compte joint', 'Divers']

  test('sont celles demandées, dans l’ordre', () => {
    expect(etat().categories).toEqual(liste)
  })
  test('remplacent l’ancienne liste restée telle quelle', () => {
    expect(actualiserCategories({ ...etat(), categories: anciennes }).categories).toEqual(liste)
  })
  test('ne touchent pas à une liste personnalisée', () => {
    const e = { ...etat(), categories: [...anciennes, 'Animaux'] }
    expect(actualiserCategories(e)).toBe(e)
  })
})
