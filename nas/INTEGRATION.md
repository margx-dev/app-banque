# Reprendre ces fichiers dans le dépôt git de Margaux

Pour l'IA de Margaux. La livraison arrive en commits (`git format-patch`, un fichier `.patch` par commit) qui partent d'une copie exacte de ce qui tourne sur le NAS. Elle ne change rien dans `serveur/`.

| Fichier | Rôle |
| --- | --- |
| `compose.yaml` | Le port `127.0.0.1:5433` de `base` et le service `sauvegarde` |
| `scripts/` | `sauvegarder.sh` et `verifier-sauvegarde.sh`, lus par `sauvegarde` |
| `.gitattributes` | Garde les `*.sh` en fins de ligne LF : en CRLF ils ne démarrent pas dans le conteneur |
| `HANDOVER.md`, `INSTALLATION.md`, `INTEGRATION.md` | La documentation |

## 1. Trouver où sont les fichiers dans ton dépôt

Cherche `compose.yaml`.

- **À la racine du dépôt** : étape 2, cas A.
- **Dans un sous-dossier** (par exemple `nas/compose.yaml`) : étape 2, cas B.
- **Ailleurs, ou modifié par rapport au NAS** : étape 3.

## 2. Appliquer les commits

Dans PowerShell, avec `chemin\des\patchs` le dossier des fichiers `.patch` :

```powershell
git switch -c feat/infra-bdd
git am --3way (Get-ChildItem "chemin\des\patchs\*.patch").FullName                  # cas A
git am --3way --directory=nas (Get-ChildItem "chemin\des\patchs\*.patch").FullName  # cas B, ici le sous-dossier nas
```

Les fichiers sont numérotés (`0001-…`) : garde cet ordre. Si un commit entre en conflit, `git am --abort` annule tout, puis passe à l'étape 3. Ne règle pas un conflit de `compose.yaml` en supprimant des lignes de ton dépôt sans comprendre ce qu'elles font.

## 3. Reprendre à la main

1. `compose.yaml` : dans `base`, ajoute `ports: ["127.0.0.1:5433:5432"]` ; ajoute le service `sauvegarde` tel quel. Ne touche à rien d'autre.
2. Copie `scripts/` et `.gitattributes` (si tu as déjà un `.gitattributes`, ajoute seulement la ligne `*.sh text eol=lf`).
3. Copie les trois documents. S'ils existent déjà dans ton dépôt, prends ceux de cette livraison : ils décrivent l'installation réelle.

## 4. Vérifier

- `git ls-files --eol scripts` : les deux scripts affichent `w/lf`. Sinon : `git add --renormalize scripts`.
- `git diff --stat main..HEAD -- serveur` (remplace `main` par ta branche de départ) : aucune ligne.
- `git ls-files | Select-String secrets` ne doit rien afficher, et aucun mot de passe ne doit figurer dans un fichier suivi.

## 5. Mettre en service

Copie `compose.yaml`, `scripts/` et les documents dans `<NAS>` (le dossier `Apps\app-banque`), puis demande à l'administrateur de suivre `INSTALLATION.md`. La suite est dans `HANDOVER.md`.
