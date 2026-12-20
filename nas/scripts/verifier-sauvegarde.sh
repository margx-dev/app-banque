#!/bin/sh
# Healthcheck of the backup service. Usage: sh verifier-sauvegarde.sh
DOSSIER=${DOSSIER_SAUVEGARDES:-/sauvegardes}
# One dump a day, plus margin: the service turns unhealthy when the newest one is older than this.
AGE_MAXIMAL_MINUTES=${AGE_MAXIMAL_MINUTES:-1560}

if [ -n "$(find "$DOSSIER" -maxdepth 1 -name 'comptes-*.sql.gz' -mmin -"$AGE_MAXIMAL_MINUTES" 2>/dev/null)" ]; then
  exit 0
fi
echo "aucune sauvegarde de moins de $((AGE_MAXIMAL_MINUTES / 60)) h dans $DOSSIER" >&2
exit 1
