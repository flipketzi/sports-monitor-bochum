@echo off
setlocal EnableExtensions
rem Startet Sports Monitor lokal: findet Node, baut bei Bedarf neu, startet den Server
rem und oeffnet den Browser. Bewusst ohne Klammerbloecke (robuster in Batch).
title Sports Monitor - Tennis Bochum
cd /d "%~dp0"

set "PORT=3000"
set "URL=http://localhost:%PORT%"
if "%~1"==":open-browser" goto :open-browser

rem --- Node finden: bevorzugt Node 26 aus nvm-windows, sonst das Node im PATH ---
for /d %%D in ("%APPDATA%\nvm\v26.*") do set "NODE_DIR=%%~fD"
if defined NODE_DIR set "PATH=%NODE_DIR%;%PATH%"
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=12)?0:1)" 2>nul
if errorlevel 1 goto :no-node

rem --- Laeuft die App schon? Dann nur den Browser oeffnen ---
curl -s -o nul --max-time 2 "%URL%" 2>nul
if errorlevel 1 goto :prepare
echo Die App laeuft bereits: %URL%
if not defined SM_NO_BROWSER start "" "%URL%"
exit /b 0

:prepare
rem --- Abhaengigkeiten und Build nur bei Bedarf ---
if exist "node_modules\next\package.json" goto :check-build
echo Installiere Abhaengigkeiten ...
call npm install
if errorlevel 1 goto :failed

:check-build
node scripts\needs-build.mjs
if not errorlevel 1 goto :start
echo Baue die App neu ...
call npm run build
if errorlevel 1 goto :failed

:start
rem --- Browser im Hintergrund oeffnen, sobald der Server antwortet ---
if not defined SM_NO_BROWSER start "" /b cmd /c call "%~f0" :open-browser
echo.
echo Sports Monitor laeuft auf %URL%
echo Zum Beenden dieses Fenster schliessen oder Strg+C druecken.
echo.
call npx next start -p %PORT%
exit /b %errorlevel%

:open-browser
rem Wartet bis zu 60 Sekunden auf den Server und oeffnet dann den Browser.
for /l %%i in (1,1,60) do call :try-open && exit /b 0
exit /b 0

:try-open
timeout /t 1 /nobreak >nul
curl -s -o nul --max-time 1 "%URL%" 2>nul
if errorlevel 1 exit /b 1
start "" "%URL%"
exit /b 0

:no-node
echo Node.js 22.12 oder neuer wurde nicht gefunden.
echo Bitte Node 26 installieren, z. B. mit: nvm install 26
pause
exit /b 1

:failed
echo.
echo Start fehlgeschlagen - siehe Meldungen oben.
pause
exit /b 1
