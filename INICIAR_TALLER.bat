@echo off
setlocal
cd /d "%~dp0"

echo Iniciando API en una ventana nueva...
start "Taller SaaS API" cmd /k "npm.cmd run dev:api"

timeout /t 2 >nul

echo Iniciando WEB en una ventana nueva...
start "Taller SaaS WEB" cmd /k "npm.cmd run dev:web"

timeout /t 3 >nul
start "" "http://localhost:5173"

echo Listo. Si es la primera vez, ejecuta primero INSTALADOR_TALLER.bat
exit /b 0
