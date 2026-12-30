#!/usr/bin/env bash
# Läuft auf dem Server (aufgerufen von scripts/deploy.sh): baut und startet die App neu und
# aktualisiert den nginx-Eintrag. Erwartet den Code in /opt/sports-monitor/app.
set -euo pipefail

BASE=/opt/sports-monitor
DOMAIN=${TENNIS_DOMAIN:?TENNIS_DOMAIN fehlt}
NGINX_CONTAINER=${NGINX_CONTAINER:-onemore-frontend-1}

if ! grep -q '^SPORTS_MONITOR_PASSWORD=.' "$BASE/.env" 2>/dev/null; then
  echo "Fehlt: $BASE/.env mit SPORTS_MONITOR_PASSWORD=..." >&2
  exit 1
fi

echo "==> Baue und starte die App"
cd "$BASE/app/deploy"
docker compose up -d --build --remove-orphans

echo "==> Warte auf die App"
for _ in $(seq 1 60); do
  state=$(docker inspect -f '{{.State.Health.Status}}' sports-monitor-app-1 2>/dev/null || true)
  [ "$state" = healthy ] && break
  sleep 2
done
[ "$state" = healthy ] || { echo "App wurde nicht gesund (Status: $state)" >&2; docker compose logs --tail 30 app >&2; exit 1; }

echo "==> nginx-Eintrag für $DOMAIN"
mkdir -p "$BASE/nginx"
# In dieselbe Datei schreiben (kein mv), damit der Bind-Mount im nginx-Container sie weiter sieht.
sed "s/__DOMAIN__/$DOMAIN/g" "$BASE/app/deploy/nginx/tennis.conf.template" > "$BASE/nginx/tennis.conf"
if docker exec "$NGINX_CONTAINER" test -f /etc/nginx/conf.d/tennis.conf; then
  docker exec "$NGINX_CONTAINER" nginx -t
  docker exec "$NGINX_CONTAINER" nginx -s reload
else
  echo "Hinweis: nginx bindet tennis.conf noch nicht ein (einmalige Einrichtung, siehe deploy/README.md)."
fi

docker image prune -f >/dev/null
echo "==> Fertig: https://$DOMAIN"
