
@echo off
title SGB Magaiver
cd /d "%~dp0"

REM ==========================================
REM CONFIGURACAO
REM ==========================================

set "COMPOSE_FILE=docker-compose.yaml"
set "PRISMA_MARKER=%~dp0api\.prisma-initialized"

REM ==========================================
REM INICIAR DOCKER
REM ==========================================

echo.
echo ==========================================
echo             SGB MAGAIVER
echo ==========================================
echo.
echo Iniciando banco de dados...
echo.

docker compose -f "%COMPOSE_FILE%" up -d

if errorlevel 1 goto erro_docker

REM ==========================================
REM AGUARDAR MYSQL
REM ==========================================

echo.
echo Aguardando MySQL ficar disponivel...

set /a tentativas=0

:aguardar_mysql

docker compose -f "%COMPOSE_FILE%" exec -T db mysqladmin ping -h 127.0.0.1 --silent >nul 2>&1

if not errorlevel 1 goto mysql_pronto

set /a tentativas+=1

if %tentativas% GEQ 30 goto erro_mysql

timeout /t 2 /nobreak >nul
goto aguardar_mysql

:mysql_pronto

echo MySQL disponivel!

REM ==========================================
REM INICIALIZACAO DO PRISMA
REM ==========================================

if exist "%PRISMA_MARKER%" goto prisma_concluido

echo.
echo ==========================================
echo       PRIMEIRA INICIALIZACAO DO PRISMA
echo ==========================================
echo.

cd /d "%~dp0api"

echo [1/3] Gerando Prisma Client...
call npx prisma generate

if errorlevel 1 goto erro_prisma

echo.
echo [2/3] Sincronizando banco de dados...
call npx prisma db push

if errorlevel 1 goto erro_prisma

echo.
echo [3/3] Executando seed...
call node prisma/seed.js

if errorlevel 1 goto erro_prisma

echo.
echo Inicializacao do Prisma concluida!

echo Inicializacao concluida em %date% %time% > "%PRISMA_MARKER%"

cd /d "%~dp0"

goto prisma_concluido

:prisma_concluido

echo.
echo Prisma ja inicializado ou configurado com sucesso!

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
echo Para fechar, pressione o X no canto 
echo superior direito em cada uma das janelas.
echo.
echo ==========================================

pause
goto fim

REM ==========================================
REM TRATAMENTO DE ERROS
REM ==========================================

:erro_docker
echo.
echo ERRO: Nao foi possivel iniciar o Docker.
pause
goto fim

:erro_mysql
echo.
echo ERRO: O MySQL nao ficou disponivel.
echo Verifique o container e os logs do Docker.
pause
goto fim

:erro_prisma
echo.
echo ERRO: Falha durante a inicializacao do Prisma.
echo.
echo Verifique a mensagem de erro acima.
echo O arquivo de controle nao foi criado.
echo A inicializacao sera tentada novamente
echo na proxima execucao.
pause
goto fim

:fim
