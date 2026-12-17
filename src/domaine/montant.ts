/** Lit un montant saisi à la française et le rend en centimes, ou null. */
export function lireMontant(texte: string): number | null {
  const propre = texte.replace(/[\s€]/g, '').replace(',', '.')
  const m = /^(-)?(\d+)(?:\.(\d{0,2}))?$/.exec(propre)
  if (!m) return null
  const centimes = Number(m[2]) * 100 + Number((m[3] ?? '').padEnd(2, '0'))
  return m[1] ? -centimes : centimes
}

const format = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

export const formaterMontant = (centimes: number) => format.format(centimes / 100 || 0)

/** Pour préremplir un champ de saisie. */
export const texteMontant = (centimes: number) => (centimes / 100).toFixed(2).replace('.', ',')
