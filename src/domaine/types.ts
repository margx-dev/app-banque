export type CompteId = 'courant' | 'epargne'
export type TypeOperation = 'depense' | 'revenu' | 'virement'

export interface Compte {
  nom: string
  /** En centimes, à la date `dateDepart`. */
  soldeDepart: number
  dateDepart: string
}

export interface Operation {
  id: string
  /** AAAA-MM-JJ */
  date: string
  /** En centimes, toujours positif : le sens vient du type. */
  montant: number
  type: TypeOperation
  /** Pour un virement, le compte débité ; l'autre compte est crédité. */
  compte: CompteId
  categorie?: string
  libelle: string
  /** Comptes sur lesquels l'opération a été retrouvée au relevé. */
  pointee: CompteId[]
  modeleId?: string
  projetId?: string
}

export interface Modele {
  id: string
  type: TypeOperation
  montant: number
  compte: CompteId
  categorie?: string
  libelle: string
  jour: number
  /** AAAA-MM du premier mois. */
  debut: string
  /** AAAA-MM du dernier mois déjà créé. */
  genereJusqua?: string
  projetId?: string
}

export interface Projet {
  id: string
  nom: string
  /** Budget visé, en centimes. */
  objectif: number
  /** Déjà réuni à la création, en centimes. */
  dejaEpargne: number
  /** AAAA-MM */
  echeance?: string
}

export interface Etat {
  version: 1
  comptes: Record<CompteId, Compte>
  operations: Operation[]
  modeles: Modele[]
  projets: Projet[]
  categories: string[]
  soldesBanque: Partial<Record<CompteId, number>>
  configure: boolean
  derniereSauvegarde?: string
}

export function etatInitial(aujourdhui: string): Etat {
  return {
    version: 1,
    comptes: {
      courant: { nom: 'Courant', soldeDepart: 0, dateDepart: aujourdhui },
      epargne: { nom: 'Épargne', soldeDepart: 0, dateDepart: aujourdhui },
    },
    operations: [],
    modeles: [],
    projets: [],
    categories: ['Courses', 'Logement', 'Transport', 'Loisirs', 'Restaurant', 'Santé', 'Compte joint', 'Divers'],
    soldesBanque: {},
    configure: false,
  }
}
