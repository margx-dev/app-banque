import type { Etat } from './types'

export const CATEGORIES = ['Compte joint', 'Essence', 'Courses', 'Vêtements', 'Restaurants']

const ANCIENNES = ['Courses', 'Logement', 'Transport', 'Loisirs', 'Restaurant', 'Santé', 'Compte joint', 'Divers']

/** Catégorie présélectionnée à la saisie. */
export const categorieParDefaut = (categories: string[]) =>
  categories.includes('Courses') ? 'Courses' : categories[0]

/** Remplace l'ancienne liste de départ, sauf si elle a été personnalisée. */
export function actualiserCategories(etat: Etat): Etat {
  const intacte = etat.categories.join('|') === ANCIENNES.join('|')
  return intacte ? { ...etat, categories: [...CATEGORIES] } : etat
}
