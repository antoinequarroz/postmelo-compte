#!/usr/bin/env bash
# Met en ligne une version du Compte Postmelo, sans rien compiler sur le VPS.
#
#   ./deploy.sh <commit>       la version de ce commit (au moins 7 caractères), construite par GitHub
#   ./deploy.sh --rollback     revient à la version d'avant la dernière mise en ligne
#
# Dans l'ordre : sauvegarde chiffrée, téléchargement de l'image (ghcr.io), démarrage, attente d'un
# service sain. S'il ne le devient pas, la version d'avant revient d'elle-même. La version en service
# est écrite dans deploy/.env (COMPTE_IMAGE), celle d'avant dans COMPTE_IMAGE_AVANT.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
repo="ghcr.io/antoinequarroz/postmelo-compte"
container="${CONTAINER:-compte}"
conf="$here/.env"
fail() { echo "Mise en ligne impossible : $*" >&2; exit 1; }

current() { docker inspect --format '{{.Config.Image}}' "$container" 2>/dev/null || true; }
setting() { [ -f "$conf" ] && sed -n "s/^$1=//p" "$conf" | tail -n 1 || true; }
save() { # <clé> <valeur> : remplace la ligne dans deploy/.env, ou l'ajoute
  touch "$conf"
  grep -v "^$1=" "$conf" > "$conf.tmp" || true
  echo "$1=$2" >> "$conf.tmp"
  mv "$conf.tmp" "$conf"
}

healthy() {
  local status=""
  for _ in $(seq 1 90); do
    status="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}sans-healthcheck{{end}}' "$container" 2>/dev/null || true)"
    [ "$status" = "healthy" ] && return 0
    [ "$status" = "unhealthy" ] && break
    # Une image ancienne sans HEALTHCHECK : en marche, et qui répond.
    if [ "$status" = "sans-healthcheck" ] && docker exec "$container" node -e "fetch('http://127.0.0.1:3000/api/demarrage').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" 2>/dev/null; then return 0; fi
    sleep 2
  done
  echo "Le service n'est pas sain (état : ${status:-inconnu})." >&2
  docker logs --tail 30 "$container" >&2 || true
  return 1
}

start() { # <image>
  COMPTE_IMAGE="$1" docker compose --project-directory "$here" -f "$here/docker-compose.yml" up -d --no-build
}

case "${1:-}" in
  --rollback)
    target="$(setting COMPTE_IMAGE_AVANT)"
    [ -n "$target" ] || fail "aucune version d'avant n'est connue (COMPTE_IMAGE_AVANT dans deploy/.env)."
    ;;
  "" | -*)
    sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'
    exit 2
    ;;
  *)
    [[ "$1" =~ ^[0-9a-f]{7,40}$ ]] || fail "« $1 » n'est pas un commit."
    sha="$(cd "$here/.." && git rev-parse --verify --quiet "$1^{commit}" || true)"
    [ -n "$sha" ] || fail "commit inconnu ici : lance d'abord git pull dans ~/compte."
    target="$repo:$sha"
    ;;
esac

before="$(current)"
[ "$before" != "$target" ] || { echo "Cette version est déjà en service : $target"; exit 0; }

# 1. Sauvegarde chiffrée, avant toute chose.
"$here/backup.sh"

# 2. L'image, téléchargée avant d'arrêter quoi que ce soit.
docker image inspect "$target" >/dev/null 2>&1 || docker pull "$target" || fail "image introuvable : $target (GitHub l'a-t-il construite ? onglet Actions > Image)."

# 3. Démarrage, puis attente d'un service sain. Sinon, la version d'avant revient.
start "$target"
if ! healthy; then
  if [ -n "$before" ]; then
    echo "Retour à la version d'avant : $before" >&2
    start "$before"
    healthy || echo "La version d'avant ne redevient pas saine non plus : docker logs $container" >&2
  fi
  fail "la nouvelle version ne démarre pas."
fi

save COMPTE_IMAGE "$target"
[ -n "$before" ] && save COMPTE_IMAGE_AVANT "$before"
echo "En service : $target ($(docker exec "$container" node -v))"
[ -n "$before" ] && echo "Retour en arrière possible : ./deploy.sh --rollback (vers $before)"
