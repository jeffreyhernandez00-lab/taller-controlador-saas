@echo off
setlocal EnableDelayedExpansion
cd /d "%~dp0"

echo ========================================
echo   CONFIGURADOR DE BASE DE DATOS
 echo ========================================

echo.
echo Pega tu DATABASE_URL de Render o Supabase.
echo Ejemplo:
echo postgresql://usuario:password@host:5432/dbname?sslmode=require
set /p DBURL="DATABASE_URL: "
set "DBURL=%DBURL%"
set "DBURL=%DBURL:"=%"

if "%DBURL%"=="" (
  echo No ingresaste ninguna URL.
  pause
  exit /b 1
)

echo %DBURL% | findstr /B /I "postgresql:// postgres://" >nul
if errorlevel 1 (
  echo.
  echo URL invalida.
  echo Debe iniciar con postgresql:// o postgres://
  pause
  exit /b 1
)

if not exist ".env" (
  copy ".env.example" ".env" >nul
)

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
"$db=$env:DBURL; $path='.env'; $content=Get-Content $path -Raw; if($content -match 'DATABASE_URL='){ $content=[regex]::Replace($content,'DATABASE_URL=.*',('DATABASE_URL=' + $db)) } else { $content += [Environment]::NewLine + ('DATABASE_URL=' + $db) }; $enc = New-Object System.Text.UTF8Encoding($false); [System.IO.File]::WriteAllText((Resolve-Path $path), $content, $enc)"

copy ".env" "apps\api\.env" >nul

echo.
echo DATABASE_URL configurada correctamente.
echo Ahora ejecuta INSTALADOR_TALLER.bat
pause
exit /b 0
