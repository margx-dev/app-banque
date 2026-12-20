# Passation : la base de données de « Mes comptes »

Document pour l'IA de Margaux, à lire en premier. Margaux apprend : explique ce que tu fais et pourquoi avant de le faire, une étape à la fois. L'application (`serveur/`) est à elle, tu peux la faire évoluer. L'infrastructure fournit seulement une base PostgreSQL où travailler, l'accès depuis son PC, des sauvegardes et ce mode d'emploi.

## Ce qui est en place

Sur le NAS, dans `Apps/app-banque`, le dossier personnel de Margaux. Son PC le voit comme un dossier réseau, noté `<NAS>` dans les commandes ci-dessous.

| Élément | Rôle |
| --- | --- |
| `base` | PostgreSQL 17, base `comptes`, utilisateur `comptes`, joignable depuis son PC par Tailscale |
| `appli` | Son serveur (`serveur/`) : il sert l'application du téléphone sur `https://nas-manu.tail328a43.ts.net:8443` et garde une copie des comptes par jour dans la table `sauvegardes` |
| `sauvegarde` | Un dump complet de la base par jour dans `sauvegardes/` |
| `secrets.env` | Les mots de passe, jamais dans git |
| `donnees/` | Les fichiers de PostgreSQL : « Permission denied » est normal |

Ni Margaux ni toi n'avez accès à Docker : ce qui en dépend passe par l'administrateur (plus bas).

## Règles

- `secrets.env` : n'affiche ni ne recopie aucune valeur, nulle part. Le mot de passe de la base se lit dans la variable d'environnement `PGPASSWORD`. Ne l'écris dans aucun fichier du dépôt, ni dans une chaîne de connexion enregistrée.
- Jamais d'ouverture à internet : pas de `tailscale funnel`, pas de redirection de port sur la box.
- Ne touche pas à `donnees/`.
- Tout essai de développement se fait dans la base locale `comptes_dev` (voir « Base de développement locale »), jamais dans `comptes` du NAS. Pour lire un dump contenant de vrais comptes, utilise la base `essai` du NAS, pas la base locale.
- Le code se change dans git, puis se copie sur le NAS : jamais d'édition directe sur le NAS.

## Se connecter à la base

Une seule fois :

1. **Tailscale.** Le PC doit être connecté avec le compte de Margaux. Test, sans mot de passe : `Test-NetConnection nas-manu.tail328a43.ts.net -Port 5433` doit afficher `TcpTestSucceeded : True`. Le nom complet est obligatoire : `nas-manu` seul ne marche pas depuis son compte.
2. **Mot de passe.** Margaux le copie du NAS vers une variable utilisateur sans l'afficher, puis relance PowerShell et ton application :
   ```powershell
   $fichier = "<NAS>\secrets.env"
   $valeur = (Get-Content $fichier | Where-Object { $_ -like "PGPASSWORD=*" }) -replace "^PGPASSWORD=", ""
   [Environment]::SetEnvironmentVariable("PGPASSWORD", $valeur, "User")
   ```
3. **Un client.** `psql --version` doit répondre 17 ou plus (outils en ligne de commande de PostgreSQL, sans le serveur). Un autre client convient pour lire (DBeaver, pgAdmin, bibliothèque Python ou Node), mais la restauration d'un dump demande psql. Un client graphique ne lit pas `PGPASSWORD` : Margaux saisit alors le mot de passe elle-même.

Ensuite. Le port est 5433, pas le port par défaut de psql : garde `-p 5433` dans chaque commande.

```powershell
psql -h nas-manu.tail328a43.ts.net -p 5433 -U comptes -d comptes -c "select count(*) from sauvegardes"
```

Chaîne de connexion, sans mot de passe (les outils de la famille PostgreSQL et la bibliothèque `pg` prennent `PGPASSWORD` tout seuls) :

```
postgresql://comptes@nas-manu.tail328a43.ts.net:5433/comptes
```

La table `sauvegardes` est créée par l'application à son démarrage : `jour`, `recu_le`, `appareil`, `etat` (JSON). Une ligne par jour.

## Base de développement locale

Le PC de Margaux fait tourner un PostgreSQL 17 local pour développer sans risque : c'est la base de test. La base du NAS est la production.

| | Local (dev) | NAS (prod) |
| --- | --- | --- |
| Adresse | `localhost`, port 5432 | `nas-manu.tail328a43.ts.net`, port 5433 |
| Base | `comptes_dev` | `comptes` |
| Utilisateur | `comptes`, sans mot de passe | `comptes`, mot de passe dans `PGPASSWORD` |

```powershell
psql -h localhost -p 5432 -U comptes -d comptes_dev
```

- Le serveur local n'écoute que sur `127.0.0.1` et `::1` et accepte les connexions locales sans mot de passe (`trust`). Il ne doit contenir **aucun vrai compte** : données de test seulement.
- `PGPASSWORD` (celui du NAS) est ignoré par la base locale.
- **Avant tout `insert`, `update`, `delete` ou `drop`, vérifie la base : sans `-h`, psql vise le local ; la production demande toujours `-h nas-manu.tail328a43.ts.net -p 5433`.**
- Service Windows : `postgresql-x64-17`, démarrage automatique.

## À savoir avant de modifier quoi que ce soit

- `comptes` est superutilisateur : il peut tout lire, tout changer et supprimer la base entière. Rien ne protège d'une erreur.
- Le téléphone utilise cette même base `comptes`. Supprimer la table, renommer une colonne ou faire un `delete` efface ou casse les vraies données de l'application.
- Pour comprendre, un `select` sur `comptes` est sans risque. Pour essayer du code, travaille dans la base locale `comptes_dev`. Pour regarder le contenu d'un dump, crée la base `essai` sur le NAS (commande dans « Lire une sauvegarde »).
- La connexion passe par Tailscale, chiffrée entre le PC et le NAS. PostgreSQL n'est joignable ni depuis le réseau local du NAS, ni depuis internet.

## Sauvegardes

Le service `sauvegarde` écrit `sauvegardes/comptes-AAAA-MM-JJ.sql.gz` (heure de Paris) : un dump complet de `comptes`, en SQL compressé, pris peu après minuit (et au lancement du service si le fichier du jour manque) : ce que le téléphone envoie ensuite n'y figure qu'à partir du lendemain. Les 30 derniers jours sont gardés, et les 7 plus récents le restent toujours. Le dernier doit avoir moins de 26 heures ; sinon le service passe `unhealthy` et l'administrateur peut lire ses journaux.

- Ces fichiers appartiennent au compte de Margaux : elle peut les lire et les supprimer, donc toi aussi. Ils protègent d'une mauvaise manipulation dans la base. Ils ne protègent ni de la suppression du dossier `sauvegardes/`, ni d'une panne du NAS : si les comptes comptent, copie de temps en temps le dernier fichier ailleurs (PC, clé USB).
- N'y range aucun fichier à toi : un nom `comptes-*.sql.gz` y est supprimé après 30 jours.
- Un dump contient les vrais comptes : ne le mets ni dans git ni dans un message.

### Lire une sauvegarde dans la base d'essai

Remplace `AAAA-MM-JJ` par le jour voulu. Chaque commande `psql` nomme sa base : **garde `-d essai`**. Sans `-d`, psql se connecte à `comptes`, et le dump (qui commence par supprimer puis recréer la table) remplacerait les vraies données.

```powershell
# 1. Décompresser la copie (Windows n'a pas gunzip)
$archive = "<NAS>\sauvegardes\comptes-AAAA-MM-JJ.sql.gz"
$sql = "$env:TEMP\comptes.sql"
$entree = [System.IO.File]::OpenRead($archive)
$sortie = [System.IO.File]::Create($sql)
$gzip = New-Object System.IO.Compression.GZipStream($entree, [System.IO.Compression.CompressionMode]::Decompress)
$gzip.CopyTo($sortie); $gzip.Close(); $sortie.Close(); $entree.Close()

# 2. Créer la base d'essai (si elle existe déjà : DROP DATABASE essai, puis CREATE) et y charger le dump
psql -h nas-manu.tail328a43.ts.net -p 5433 -U comptes -d comptes -c "CREATE DATABASE essai"
psql -h nas-manu.tail328a43.ts.net -p 5433 -U comptes -d essai -v ON_ERROR_STOP=1 -f $sql

# 3. Regarder, puis nettoyer
psql -h nas-manu.tail328a43.ts.net -p 5433 -U comptes -d essai -c "select jour, appareil from sauvegardes order by jour desc"
Remove-Item $sql
```

Le dump contient des commandes `\restrict` que seul psql comprend : ne l'exécute pas avec une bibliothèque.

## Faire évoluer le serveur

1. Change le code dans git. Pour l'essayer sans toucher aux vraies données, lance-le sur la base locale `comptes_dev` (Node 22 ou plus ; le NAS utilise Node 24), depuis `serveur/` :
   ```powershell
   npm install
   $env:PGHOST = "localhost"; $env:PGPORT = "5432"; $env:PGUSER = "comptes"; $env:PGDATABASE = "comptes_dev"
   $env:MOT_DE_PASSE = "mot-de-passe-d-essai"
   node demarrer.mjs
   ```
   `MOT_DE_PASSE` (8 caractères minimum) n'est qu'un mot de passe d'essai de l'API locale. `PGPASSWORD` est déjà défini (étape « Se connecter »).
2. Copie les fichiers modifiés de `serveur/` vers `<NAS>\serveur\`, sans `node_modules/`. Si tu ajoutes une dépendance, copie aussi `serveur/node_modules/` : il n'est pas dans git.
3. Le serveur ne se recharge pas seul : demande à l'administrateur de le redémarrer (tableau ci-dessous). Tant qu'il est arrêté, le téléphone ne peut pas envoyer sa copie. Si le code est faux, Docker relance le serveur en boucle : corrige, recopie, redemande un redémarrage.

## Ce qui demande l'administrateur

Donne-lui la commande exacte, à lancer dans `/volume1/@home/Ptit Bouchon/Apps/app-banque` :

| Besoin | Commande |
| --- | --- |
| Voir l'état des services | `docker compose -p app-banque ps` |
| Redémarrer `appli` après un changement de `serveur/` | `docker compose -p app-banque restart appli` |
| Lire les journaux (`appli`, `base` ou `sauvegarde`) | `docker compose -p app-banque logs --tail 100 appli` |
| Appliquer un changement de `compose.yaml` ou de `secrets.env` | `docker compose -p app-banque up -d` |
| Appliquer un changement de `scripts/` | `docker compose -p app-banque restart sauvegarde` |
| Mettre à jour les images | `docker compose -p app-banque pull && docker compose -p app-banque up -d` |
| Rouvrir l'accès au port 5433 (Tailscale) | `INSTALLATION.md`, étape 5 |
| Restaurer une sauvegarde dans la vraie base | ci-dessous |

Restaurer dans `comptes` remplace tout son contenu par celui du fichier : les envois du téléphone faits depuis ce jour sont perdus. Il faut le jour voulu, puis :

```sh
docker compose -p app-banque stop appli
gunzip -c sauvegardes/comptes-AAAA-MM-JJ.sql.gz | docker compose -p app-banque exec -T base psql -U comptes -d comptes -v ON_ERROR_STOP=1 --single-transaction
docker compose -p app-banque start appli
```

## Si ça bloque

| Symptôme | Piste |
| --- | --- |
| `TcpTestSucceeded : False`, ou la connexion attend sans fin | PC non connecté à Tailscale, ou avec un autre compte ; ou le relais ou le droit `tcp:5433` manque : l'administrateur reprend `INSTALLATION.md`, étape 5 |
| `could not translate host name` | Nom trop court : utiliser `nas-manu.tail328a43.ts.net` |
| `password authentication failed` | `PGPASSWORD` vide ou faux, ou ton application lancée avant de l'avoir définie : relance-la. Changer `secrets.env` ne change pas le mot de passe déjà enregistré dans la base |
| `connection refused` | La base est arrêtée : l'administrateur lance `docker compose -p app-banque ps` |
| `psql` ou `pg_dump` : `server version mismatch` ou `invalid command \restrict` | Client trop ancien : installer PostgreSQL 17 ou plus (outils en ligne de commande) |
| `relation "sauvegardes" does not exist` | L'application n'a pas encore démarré, ou tu es dans `essai` ou `comptes_dev`, où l'application n'a pas encore tourné : voir les journaux de `appli` |
| L'application ne prend pas un changement de code | Fichier copié ailleurs que dans `<NAS>\serveur\`, ou `appli` non redémarrée |
| Plus rien ne répond après une copie | Fichier à moitié copié ou erreur de code : recopier un fichier complet et corrigé, puis `restart appli` |
| Pas de fichier du jour dans `sauvegardes/` | L'administrateur lit les journaux de `sauvegarde` : cause fréquente, dossier créé par Docker au nom de root (`INSTALLATION.md`, étape 2) |
