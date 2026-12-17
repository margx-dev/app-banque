const deux = (n: number) => String(n).padStart(2, '0')

export function aujourdhui(d = new Date()): string {
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`
}

export const moisDe = (date: string) => date.slice(0, 7)

export function moisSuivant(mois: string): string {
  const [a, m] = mois.split('-').map(Number)
  return m === 12 ? `${a + 1}-01` : `${a}-${deux(m + 1)}`
}

export function dateDansMois(mois: string, jour: number): string {
  const [a, m] = mois.split('-').map(Number)
  const dernier = new Date(a, m, 0).getDate()
  return `${mois}-${deux(Math.min(jour, dernier))}`
}

export const nomDuMois = (mois: string) =>
  new Date(`${mois}-01T12:00:00`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })

export const jourCourt = (date: string) => `${date.slice(8)}/${date.slice(5, 7)}`

export function moisPrecedent(mois: string): string {
  const [a, m] = mois.split('-').map(Number)
  return m === 1 ? `${a - 1}-12` : `${a}-${deux(m - 1)}`
}
