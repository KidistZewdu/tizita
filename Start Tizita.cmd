@echo off
setlocal
cd /d "%~dp0"
set "PORT=4200"
set "NEXT_TELEMETRY_DISABLED=1"
where.exe node >nul 2>nul
if errorlevel 1 (
  echo The local server needs Node.js 24.
  goto offline
)
if exist "out\index.html" goto launch
if not exist "package.json" (
  echo The site files are missing. Extract the complete ZIP before starting.
  goto offline
)
if not exist "node_modules\next\package.json" (
  call npm ci --no-audit --no-fund
  if errorlevel 1 goto offline
)
call npm run build
if errorlevel 1 goto offline
:launch
echo Keep this window open while you explore Tizita. Press Ctrl+C to stop.
node "tools\serve.mjs"
if not errorlevel 1 exit /b 0
echo If Tizita is already running, visit http://127.0.0.1:%PORT%/
:offline
if exist "Tizita.html" echo For offline viewing without Node.js, open Tizita.html in this folder.
if exist "dist\Tizita.html" echo For offline viewing without Node.js, open dist\Tizita.html.
pause
exit /b 1
