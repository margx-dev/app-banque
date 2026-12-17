# Application de tenue de comptes : conception

Validée le 17 décembre 2026.

## Le besoin

Une application de tenue de comptes personnelle, sur iPhone, inspirée de MoneyCoach, avec un budget et une présentation plus simples, et le pointage des opérations en fin de mois.

- Application web gratuite, ajoutée à l'écran d'accueil.
- Un compte courant et un compte épargne.
- Saisie rapide des dépenses.
- Un seul indicateur de budget : « il me reste X € ce mois-ci ».
- Pointage face au relevé de banque.
- En français, en euros.

**Hors périmètre :** widgets, raccourci de saisie direct, compte joint, connexion à la banque, import de fichiers, plafonds par catégorie, synchronisation entre appareils, reprise de l'historique MoneyCoach.

## Écrans

Trois onglets, et un bouton « + » pour saisir une opération.

| Écran | Contenu |
| --- | --- |
| Accueil | Reste à dépenser et son détail, soldes des comptes, dernières opérations |
| Saisie | Montant sur un grand clavier, catégorie en un toucher, date du jour préremplie ; dépense, revenu ou virement |
| Pointage | Choix du compte, solde de la banque, solde pointé, écart, opérations à cocher |
| Réglages | Revenus et charges fixes, catégories, soldes de départ, sauvegarde et restauration |

## Règles de calcul

- **Reste à dépenser** = revenus du mois − charges fixes du mois − dépenses du mois − virements nets vers l'épargne. Il porte sur le compte courant.
- Les revenus et charges fixes comptent dès le 1er du mois.
- Il repart de zéro chaque mois, sans report.
- Un versement au compte joint est une dépense.
- **Solde d'un compte** = solde de départ + opérations datées d'aujourd'hui ou avant.
- **Solde pointé** = solde de départ + opérations cochées.
- **Écart** = solde de la banque − solde pointé. À 0 €, les comptes sont justes.
- Les montants sont stockés en centimes entiers, pour éviter les erreurs d'arrondi.

## Technique

- React et TypeScript, construits avec Vite.
- Données dans la base du navigateur (IndexedDB), sur l'iPhone uniquement.
- Fonctionne sans réseau.
- Hébergement statique gratuit.
- Calculs isolés de l'interface et couverts par des tests automatiques.

**Données :** comptes (nom, solde de départ), opérations (date, montant, compte, catégorie, libellé, pointée), modèles mensuels (revenus et charges fixes), catégories.

**Cas particuliers**

- Les opérations fixes sont créées à l'ouverture de l'app, y compris pour les mois manqués, sans doublon. Une occurrence supprimée n'est pas recréée.
- Modifier un modèle ne change pas les mois passés.
- Une restauration demande confirmation et refuse un fichier invalide sans toucher aux données.

## Exigences générales

- Un seul utilisateur, quelques milliers d'opérations au plus, affichage immédiat.
- Aucune donnée bancaire envoyée sur internet ; le code hébergé peut être public.
- Entretien à la demande par le propriétaire du projet.

## Risques acceptés

- **Perte des données** si l'app est supprimée ou le téléphone perdu : l'export de sauvegarde est le seul recours, l'app rappellera de le faire.
- **Pas de widgets** : ils demanderaient une application native et le compte développeur Apple payant.

## Journal des décisions

| Décision | Écartée(s) | Raison |
| --- | --- | --- |
| Application web | App iPhone native | Pas de Mac, gratuité voulue |
| Pas de raccourci de saisie | Bouton via Raccourcis | Il ouvrirait Safari, dont les données sont séparées |
| Pointage avec solde de la banque | Import de relevé ; simple coche | Correspond à la façon de faire les comptes |
| Un chiffre « reste à dépenser » | Plafonds par catégorie | Le budget de MoneyCoach est jugé trop complexe |
| Courant et épargne | Compte joint suivi | Choix de l'utilisateur |
| React et TypeScript | HTML et JavaScript sans outils | Maintenance et tests des calculs |

## Précision ajoutée à la construction

Les opérations datées avant la date du solde de départ sont déjà comprises dans ce solde. Elles comptent dans le « reste à dépenser » du mois, mais ni dans le solde ni dans le pointage.

## Ajout : synthèse mensuelle

Un onglet « Synthèse » montre, mois par mois, un camembert des dépenses du compte courant par catégorie (charges fixes comprises, virements exclus), le détail d'une catégorie au toucher, et le bilan du mois.

## Ajout : projets

- Un projet a un nom, un budget visé, un mois d'échéance facultatif et un montant déjà mis de côté.
- « Mis de côté » : ce montant, plus les virements courant vers épargne rattachés au projet.
- Une dépense de projet est une dépense comme les autres : elle reste visible partout. Aucune règle particulière pour « il me reste ».
- Le camembert et la comparaison comptent désormais les dépenses des deux comptes. « Il me reste » ne porte toujours que sur le compte courant.
- Écarté : masquer des mois les dépenses couvertes par l'épargne du projet (l'utilisateur veut voir chaque dépense).
