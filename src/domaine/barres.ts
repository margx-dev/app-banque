/** Position des barres et de la ligne zéro, en % de la hauteur du graphique. */
export function placerBarres(valeurs: number[]) {
  const min = Math.min(0, ...valeurs)
  const etendue = Math.max(0, ...valeurs) - min || 1
  const zero = ((0 - min) / etendue) * 100
  const barres = valeurs.map((v) => {
    const hauteur = (Math.abs(v) / etendue) * 100
    return { bas: v < 0 ? zero - hauteur : zero, hauteur }
  })
  return { zero, barres }
}
