#!/usr/bin/env bash
# Spielt den aktuellen Stand (ohne node_modules, Build und ignorierte Dateien wie .env.local)
# auf den Server und startet die App dort neu.
#
#   DEPLOY_TARGET=root@<server-ip> TENNIS_DOMAIN=<domain> bash scripts/deploy.sh
set -euo pipefail

TARGET=${DEPLOY_TARGET:?DEPLOY_TARGET fehlt, z. B. root@1.2.3.4}
DOMAIN=${TENNIS_DOMAIN:?TENNIS_DOMAIN fehlt, z. B. tennis.example.de}
cd "$(dirname "$0")/.."

if [ -n "$(git status --porcelain)" ]; then
  echo "Hinweis: Es gibt nicht committete Änderungen – sie werden mit ausgeliefert."
fi

echo "==> Übertrage Code nach $TARGET"
git ls-files -co --exclude-standard -z | tar --null -T - -cf - | ssh "$TARGET" '
  set -e
  rm -rf /opt/sports-monitor/app.new
  mkdir -p /opt/sports-monitor/app.new
  tar -xf - -C /opt/sports-monitor/app.new
  rm -rf /opt/sports-monitor/app
  mv /opt/sports-monitor/app.new /opt/sports-monitor/app'

ssh "$TARGET" "TENNIS_DOMAIN='$DOMAIN' bash /opt/sports-monitor/app/deploy/server-update.sh"
