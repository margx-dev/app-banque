# Mes comptes : installation sur le NAS

Pour l'administrateur du NAS. Margaux n'a pas accès à Docker. Chaque étape peut être rejouée sans danger. Pour tout le reste (se connecter à la base, sauvegardes, dépannage), voir `HANDOVER.md`.

Dossier du projet : `/volume1/@home/Ptit Bouchon/Apps/app-banque`, dans le dossier personnel de Margaux (uid:gid `1002:100`), jamais dans un partage public. Projet Docker : `app-banque`. Toutes les commandes ci-dessous se lancent dans ce dossier.

| Élément | Rôle |
| --- | --- |
| `compose.yaml` | Trois services : `base` (PostgreSQL 17, `127.0.0.1:5433`), `appli` (Node 24, `127.0.0.1:8787`), `sauvegarde` (un dump par jour) |
| `secrets.env` | `POSTGRES_PASSWORD`, `PGPASSWORD` (même valeur), `MOT_DE_PASSE`. Jamais dans git |
| `scripts/` | `sauvegarder.sh` et `verifier-sauvegarde.sh`, lus par le service `sauvegarde` |
| `serveur/` | Le code de Margaux, avec son dossier `node_modules/` |
| `donnees/` | La base. Elle appartient à PostgreSQL : ne pas y toucher |
| `sauvegardes/` | Les dumps. À créer avant le lancement (étape 2) |

## 1. Mettre les fichiers en place

Copier `compose.yaml` et `scripts/` dans le dossier du projet. `serveur/`, `secrets.env` et `donnees/` ne changent pas.

## 2. Créer le dossier des sauvegardes

Au nom de Margaux, en root. S'il manque, Docker le crée au nom de root et le service `sauvegarde` affiche une erreur au lieu de sauvegarder :

```sh
mkdir -p sauvegardes && chown 1002:100 sauvegardes && chmod 700 sauvegardes
```

## 3. Lancer

```sh
docker compose -p app-banque up -d
```

Sur une installation existante, `base` est recréée (le port publié 5433 est nouveau) : la base est indisponible quelques secondes, les données de `donnees/` ne bougent pas, et `appli` se reconnecte seule. Le service `sauvegarde` est créé.

## 4. Vérifier

```sh
docker compose -p app-banque ps
curl http://127.0.0.1:8787/api/info
ls -l sauvegardes
```

- `base` est `healthy`, avec `127.0.0.1:5433->5432/tcp` : le port ne doit jamais apparaître sans `127.0.0.1`.
- `appli` est `Up`, `curl` répond `{"nas":true}`.
- `sauvegarde` est `healthy` et `sauvegardes/` contient `comptes-AAAA-MM-JJ.sql.gz` du jour, une minute après le lancement.

## 5. Ouvrir le port 5433 au réseau Tailscale (une seule fois)

1. **Droits.** Dans la politique Tailscale, retrouver l'entrée qui donne au compte de Margaux le port 8443 sur le NAS, et y ajouter le port 5433 sans retirer le 8443. Sans cela sa connexion reste sans réponse. Syntaxe `grants` : `"ip": ["tcp:8443", "tcp:5433"]`. Ancienne syntaxe `acls` : ajouter `<cible du NAS>:5433` dans `dst`, à côté de `<cible du NAS>:8443`.
2. **Relais.** Dans le conteneur Tailscale du NAS (celui qui publie déjà le port 8443) :
   ```sh
   tailscale serve status
   tailscale serve --bg --tcp=5433 tcp://127.0.0.1:5433
   ```
   Le port 5432 du NAS appartient à la base système d'UGOS (`ugreen-psql`) et le 5432 du réseau Tailscale reste réservé à l'administrateur : la base de Margaux utilise donc 5433 des deux côtés. `status` d'abord, pour ne rien écraser. Le trafic reste dans le tunnel WireGuard, chiffré : PostgreSQL lui-même n'est pas joignable depuis le réseau local. Pour retirer le relais : `tailscale serve --tcp=5433 off`.
3. **Tester**, depuis un appareil autorisé du réseau Tailscale (le mot de passe est celui de `PGPASSWORD`) :
   ```sh
   psql "host=nas-manu.tail328a43.ts.net port=5433 user=comptes dbname=comptes" -c "select 1"
   ```
   Le nom complet est obligatoire depuis le compte de Margaux.

Jamais `tailscale funnel` ni redirection de port sur la box : ils ouvriraient la base à internet.

## 6. Prévenir Margaux

Lui dire que `HANDOVER.md` est prêt : son IA y trouve la connexion, les sauvegardes et ce qui passe par toi.

## Bon à savoir

- `secrets.env` n'est lu que lorsque les conteneurs sont créés : `up -d` après toute modification.
- Changer `POSTGRES_PASSWORD` après la première initialisation ne change pas le mot de passe de la base.
- `appli` ne recharge pas son code : après un changement dans `serveur/`, `docker compose -p app-banque restart appli`.
