#!/bin/sh
# Daily compressed dump of the database into sauvegardes/. Usage: sh sauvegarder.sh [--boucle|--une-fois]
umask 077

DOSSIER=${DOSSIER_SAUVEGARDES:-/sauvegardes}
JOURS_CONSERVES=${JOURS_CONSERVES:-30}
COPIES_MINIMALES=${COPIES_MINIMALES:-7}
PAUSE_SECONDES=${PAUSE_SECONDES:-600}

journaliser() { echo "$(date '+%F %T') sauvegarde : $*"; }
signaler() { echo "$(date '+%F %T') sauvegarde : ERREUR : $*" >&2; }

verifier_dossier() {
  if [ -d "$DOSSIER" ] && [ -w "$DOSSIER" ]; then return 0; fi
  signaler "le dossier $DOSSIER n'existe pas ou n'est pas modifiable par l'utilisateur $(id -u):$(id -g)."
  signaler "Docker le crée au nom de root quand il manque. L'administrateur doit, dans le dossier du projet : mkdir -p sauvegardes && chown 1002:100 sauvegardes && chmod 700 sauvegardes"
  return 1
}

# A dump is written to a temporary name and renamed only once complete: a reader never sees a half file.
dumper() {
  fichier="$DOSSIER/comptes-$(date +%F).sql.gz"
  temporaire="$fichier.part"
  if pg_dump --clean --if-exists --no-owner --compress=gzip:6 --file="$temporaire" &&
    gzip -t "$temporaire" && mv "$temporaire" "$fichier"; then
    journaliser "ok : $fichier ($(wc -c < "$fichier") octets)"
    return 0
  fi
  rm -f "$temporaire"
  signaler "le dump a échoué (message de pg_dump ci-dessus) : rien n'a été supprimé, nouvel essai dans $PAUSE_SECONDES s"
  return 1
}

supprimer_temporaires_abandonnes() {
  find "$DOSSIER" -maxdepth 1 -name 'comptes-*.sql.gz.part' -mmin +60 -delete
}

# Only called after a successful dump. Names carry the date, so reverse alphabetical order is newest first.
supprimer_anciennes_sauvegardes() {
  limite_en_minutes=$((JOURS_CONSERVES * 24 * 60))
  ls -1 "$DOSSIER"/comptes-*.sql.gz 2>/dev/null | sort -r | tail -n +"$((COPIES_MINIMALES + 1))" |
    while read -r ancienne; do
      [ -n "$(find "$ancienne" -mmin +"$limite_en_minutes")" ] || continue
      if rm -f "$ancienne"; then journaliser "supprimée (plus de $JOURS_CONSERVES jours) : $ancienne"
      else signaler "impossible de supprimer $ancienne"; fi
    done
}

un_cycle() {
  verifier_dossier || return 1
  supprimer_temporaires_abandonnes
  [ -e "$DOSSIER/comptes-$(date +%F).sql.gz" ] && return 0
  dumper && supprimer_anciennes_sauvegardes
}

# `wait` instead of a plain sleep, so docker stop is not held up until the pause ends.
boucle() {
  trap 'exit 0' TERM INT
  while true; do
    un_cycle
    sleep "$PAUSE_SECONDES" &
    wait $!
  done
}

case "${1:---boucle}" in
  --une-fois) un_cycle ;;
  *) boucle ;;
esac
