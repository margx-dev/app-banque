// Dessine les icônes (un « € » blanc sur fond bleu) sans dépendance.
import { writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'

function bloc(type, donnees) {
  const corps = Buffer.concat([Buffer.from(type), donnees])
  const taille = Buffer.alloc(4)
  const somme = Buffer.alloc(4)
  taille.writeUInt32BE(donnees.length)
  somme.writeUInt32BE(crc32(corps))
  return Buffer.concat([taille, corps, somme])
}

function blanc(x, y) {
  const r = Math.hypot(x - 0.54, y - 0.5)
  const angle = Math.abs(Math.atan2(y - 0.5, x - 0.54))
  const arc = r > 0.2 && r < 0.29 && angle > 0.75
  const barre = x > 0.2 && x < 0.56 && (Math.abs(y - 0.45) < 0.028 || Math.abs(y - 0.55) < 0.028)
  return arc || barre
}

for (const n of [180, 512]) {
  const lignes = Buffer.alloc(n * (n * 3 + 1))
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const couleur = blanc((x + 0.5) / n, (y + 0.5) / n) ? [255, 255, 255] : [91, 63, 214]
      lignes.set(couleur, y * (n * 3 + 1) + 1 + x * 3)
    }
  }
  const entete = Buffer.alloc(13)
  entete.writeUInt32BE(n, 0)
  entete.writeUInt32BE(n, 4)
  entete.set([8, 2, 0, 0, 0], 8)
  writeFileSync(new URL(`../public/icone-${n}.png`, import.meta.url), Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    bloc('IHDR', entete), bloc('IDAT', deflateSync(lignes)), bloc('IEND', Buffer.alloc(0)),
  ]))
}
