
@echo off
title SGB Magaiver
cd /d "%~dp0"

REM ==========================================
REM CONFIGURACAO
REM ==========================================

set "COMPOSE_FILE=docker-compose.yaml"

REM ==========================================
REM INICIAR DOCKER
REM ==========================================

docker compose -f "%COMPOSE_FILE%" up -d

REM ==========================================
REM INICIAR BACKEND
REM ==========================================

start "SGB API" cmd /k "title SGB API && cd /d ""%~dp0api"" && npm start"

REM ==========================================
REM INICIAR FRONTEND
REM ==========================================

start "SGB Frontend" cmd /k "title SGB Frontend && cd /d ""%~dp0frontend"" && npm run dev -- --host 127.0.0.1"

REM ==========================================
REM ABRIR NAVEGADOR
REM ==========================================

timeout /t 5 /nobreak >nul
start "" "http://localhost:5173"

REM ==========================================
REM MENU PRINCIPAL
REM ==========================================

cls
echo.
echo ==========================================
echo             SGB MAGAIVER
echo ==========================================
echo.
echo          SISTEMA EM EXECUCAO
echo.
echo Frontend: http://localhost:5173
echo API:      http://localhost:3000
echo.
echo ==========================================
echo.
echo Pressione E para encerrar o sistema.
echo.

choice /c E /n /m "Encerrar sistema: "

REM ==========================================
REM ENCERRAMENTO
REM ==========================================

cls
echo.
echo ==========================================
echo             SGB MAGAIVER
echo ==========================================
echo.
echo Encerrando banco de dados...

docker compose -f "%COMPOSE_FILE%" down

echo.
echo ==========================================
echo          SISTEMA ENCERRADO
echo ==========================================
echo.
echo IMPORTANTE:
echo.
echo Feche manualmente as duas janelas:
echo.
echo 1. SGB API
echo 2. SGB Frontend
echo.
echo Para fechar, pressione Crtl+C
echo em cada uma das janelas.
echo.
echo ==========================================

pause
