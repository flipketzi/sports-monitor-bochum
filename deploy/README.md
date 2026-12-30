# Deployment auf dem Server

Die App läuft als Docker-Container (`sports-monitor-app-1`) neben OneMore. Port 80/443 gehören
dem nginx-Container von OneMore (`onemore-frontend-1`). Er leitet die Tennis-Domain über das
gemeinsame Docker-Netz `onemore_default` an die App weiter. Die Zertifikate holt certbot auf dem
Host über `/var/www/certbot`, wie bei OneMore.

```
Internet ─► onemore-frontend-1 (nginx, 80/443) ─┬─► OneMore
                                               └─► sports-monitor:3000 (diese App)
```

## Auf dem Server

| Pfad                                       | Inhalt                                              |
| ------------------------------------------ | --------------------------------------------------- |
| `/opt/sports-monitor/.env`                 | `SPORTS_MONITOR_PASSWORD=...` (nur hier, chmod 600) |
| `/opt/sports-monitor/app/`                 | ausgelieferter Code (wird bei jedem Deploy ersetzt) |
| `/opt/sports-monitor/nginx/tennis.conf`    | aus `deploy/nginx/tennis.conf.template` erzeugt     |
| `/opt/onemore/docker-compose.override.yml` | bindet `tennis.conf` in den OneMore-nginx ein       |

## Update einspielen

Aus Git Bash im Projektordner:

```bash
DEPLOY_TARGET=root@178.104.86.174 TENNIS_DOMAIN=tennis.ketzberg.dev bash scripts/deploy.sh
```

Das Skript überträgt den aktuellen Stand, baut das Image auf dem Server, wartet, bis die App
gesund ist, und lädt nginx neu. OneMore läuft dabei weiter.

## Einmalige Einrichtung (bereits erledigt)

1. DNS: A-Eintrag `tennis` → Server-IP.
2. Zertifikat: `certbot certonly --webroot -w /var/www/certbot -d tennis.ketzberg.dev`.
   Die Verlängerung läuft automatisch über `certbot.timer`.
3. `/opt/onemore/docker-compose.override.yml`:
   ```yaml
   services:
     frontend:
       volumes:
         - /opt/sports-monitor/nginx/tennis.conf:/etc/nginx/conf.d/tennis.conf:ro
   ```
   Danach `cd /opt/onemore && docker compose up -d frontend`.

## Nützliche Befehle

```bash
docker logs -f sports-monitor-app-1                      # Logs der App
cd /opt/sports-monitor/app/deploy && docker compose ps   # Zustand
nano /opt/sports-monitor/.env && cd /opt/sports-monitor/app/deploy && docker compose up -d  # Passwort ändern
```
