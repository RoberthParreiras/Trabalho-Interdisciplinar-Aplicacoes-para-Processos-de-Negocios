
@echo off
title SGB Magaiver
cd /d "%~dp0"

REM ==========================================
REM CONFIGURACAO
REM ==========================================

set "COMPOSE_FILE=%~dp0docker-compose.yaml"
set "PRISMA_MARKER=%~dp0api\.prisma-initialized"

REM ==========================================
REM CRIAR ARQUIVO .ENV
REM ==========================================

echo.
echo ==========================================
echo             SGB MAGAIVER
echo ==========================================
echo.

if exist "%~dp0api\.env" goto instalar_backend

echo Criando arquivo .env da API...

if not exist "%~dp0api\.env.example" goto erro_env

copy "%~dp0api\.env.example" "%~dp0api\.env" >nul

if errorlevel 1 goto erro_env

echo Arquivo .env criado!

REM ==========================================
REM INSTALAR DEPENDENCIAS DO BACKEND
REM ==========================================

:instalar_backend

echo.
echo Verificando dependencias do Backend...

if exist "%~dp0api\node_modules\.bin\prisma.cmd" goto instalar_frontend

echo Instalando dependencias da API...
echo.

cd /d "%~dp0api"
call npm install

if errorlevel 1 goto erro_npm

REM ==========================================
REM INSTALAR DEPENDENCIAS DO FRONTEND
REM ==========================================

:instalar_frontend

echo.
echo Verificando dependencias do Frontend...

if exist "%~dp0frontend\node_modules\.bin\vite.cmd" goto iniciar_docker

echo Instalando dependencias do Frontend...
echo.

cd /d "%~dp0frontend"
call npm install

if errorlevel 1 goto erro_npm

REM ==========================================
REM INICIAR DOCKER
REM ==========================================

:iniciar_docker

cd /d "%~dp0"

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
echo Para fechar, pressione qualquer tecla
echo em cada uma das janelas.
echo.
echo ==========================================

pause
goto fim

REM ==========================================
REM TRATAMENTO DE ERROS
REM ==========================================

:erro_env
echo.
echo ERRO: Nao foi possivel criar o arquivo .env.
echo Verifique se api\.env.example existe.
pause
goto fim

:erro_npm
echo.
echo ERRO: Falha ao instalar as dependencias.
echo Verifique a mensagem do npm acima.
pause
goto fim

:erro_docker
echo.
echo ERRO: Nao foi possivel iniciar o Docker.
echo Verifique o caminho do Docker Compose.
pause
goto fim

:erro_mysql
echo.
echo ERRO: O MySQL nao ficou disponivel.
echo Verifique os logs do Docker.
pause
goto fim

:erro_prisma
echo.
echo ERRO: Falha durante a inicializacao do Prisma.
echo.
echo O arquivo de controle nao foi criado.
echo A inicializacao sera tentada novamente
echo na proxima execucao.
pause
goto fim

:fim
exit /b
