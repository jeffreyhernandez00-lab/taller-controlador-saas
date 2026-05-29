@echo off
setlocal
cd /d "%~dp0"

echo ========================================
echo   INSTALADOR - TALLER SAAS
echo ========================================

echo.
echo [1/7] Verificando Node.js...
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js no esta instalado.
  echo Descargalo aqui: https://nodejs.org/en/download
  start "" "https://nodejs.org/en/download"
  pause
  exit /b 1
)

echo [2/7] Verificando npm...
where npm >nul 2>nul
if errorlevel 1 (
  echo npm no esta disponible.
  pause
  exit /b 1
)

echo [3/7] Verificando .env...
if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo Archivo .env creado desde .env.example
) else (
  echo Archivo .env ya existe.
)

echo Copiando variables a apps/api/.env...
copy ".env" "apps\\api\\.env" >nul

for /f "tokens=1,* delims==" %%A in ('findstr /B "DATABASE_URL=" ".env"') do set "DATABASE_URL=%%B"
if "%DATABASE_URL%"=="" (
  echo DATABASE_URL no esta definido en .env
  echo Debes configurarlo antes de continuar.
  pause
  exit /b 1
)

echo %DATABASE_URL% | findstr /B /I "postgresql:// postgres://" >nul
if errorlevel 1 (
  echo.
  echo DATABASE_URL invalida.
  echo Debe iniciar con postgresql:// o postgres://
  echo Ejecuta CONFIGURAR_BD.bat y pega una URL valida de Render o Supabase.
  pause
  exit /b 1
)

echo %DATABASE_URL% | findstr /I "@localhost:5432" >nul
if not errorlevel 1 (
  echo.
  echo Detectado PostgreSQL local en localhost:5432. Validando conexion...
  powershell -NoProfile -Command "$r=Test-NetConnection -ComputerName localhost -Port 5432 -WarningAction SilentlyContinue; if($r.TcpTestSucceeded){exit 0}else{exit 1}"
  if errorlevel 1 (
    echo.
    echo No hay conexion a PostgreSQL en localhost:5432.
    echo Inicia PostgreSQL local o cambia DATABASE_URL en .env por Render/Supabase.
    pause
    exit /b 1
  )
)

echo.
echo IMPORTANTE: configura DATABASE_URL en el archivo .env antes de continuar si aun no lo hiciste.
echo Presiona una tecla para continuar con la instalacion...
pause >nul

echo [4/7] Instalando dependencias...
call npm.cmd install
if errorlevel 1 goto :error

echo [5/7] Generando cliente Prisma...
call npm.cmd run prisma:generate -w @taller/api
if errorlevel 1 goto :error

echo [6/7] Ejecutando migraciones...
call npm.cmd run prisma:deploy -w @taller/api
if errorlevel 1 (
  echo.
  echo Fallo prisma migrate deploy. Intentando alternativa prisma db push...
  call npm.cmd run prisma:push -w @taller/api
  if errorlevel 1 goto :error
)

echo [7/7] Cargando datos iniciales...
call npm.cmd run seed -w @taller/api
if errorlevel 1 goto :error

echo.
echo Instalacion completada correctamente.
echo Ahora ejecuta INICIAR_TALLER.bat para abrir la app.
pause
exit /b 0

:error
echo.
echo Ocurrio un error durante la instalacion.
echo Revisa el mensaje anterior y vuelve a intentar.
echo Si necesitas ayuda, comparte la ultima parte del error en pantalla.
pause
exit /b 1
