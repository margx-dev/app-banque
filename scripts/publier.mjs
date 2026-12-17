// Teste, construit, puis envoie dist/ sur la branche gh-pages (GitHub Pages).
import { execFileSync, execSync } from 'node:child_process'
import { mkdtempSync, cpSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const git = (dossier, ...args) => execFileSync('git', args, { cwd: dossier, encoding: 'utf8' }).trim()

execSync('npm test && npm run build', { stdio: 'inherit' })

const projet = process.cwd()
const origine = git(projet, 'remote', 'get-url', 'origin')
const nom = git(projet, 'config', 'user.name')
const email = git(projet, 'config', 'user.email')

// Copie dans un dossier jetable : la branche gh-pages ne contient que la version construite.
const copie = mkdtempSync(join(tmpdir(), 'mes-comptes-'))
try {
  cpSync(join(projet, 'dist'), copie, { recursive: true })
  writeFileSync(join(copie, '.nojekyll'), '')
  git(copie, 'init', '-q', '-b', 'gh-pages')
  git(copie, 'add', '-A')
  git(copie, '-c', `user.name=${nom}`, '-c', `user.email=${email}`, 'commit', '-q', '-m', 'chore: publication')
  git(copie, 'push', '-q', '--force', origine, 'gh-pages')
  console.log('Version envoyée. Elle sera en ligne dans une à deux minutes.')
} finally {
  rmSync(copie, { recursive: true, force: true })
}
