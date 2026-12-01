@echo off
setlocal enabledelayedexpansion
chcp 65001 >nul
cd /d "%~dp0"

echo ==================================================
echo   Bulletin Studio - Inicializacao Automatica
echo ==================================================
echo.

where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERRO] Node.js nao encontrado neste computador.
    echo Instale o Node.js LTS em: https://nodejs.org/
    echo Depois execute este arquivo novamente.
    pause
    exit /b 1
)

if not exist ".env" (
    echo [1/5] Criando arquivo .env padrao...
    if exist ".env.example" (
        copy /y ".env.example" ".env" >nul
    ) else (
        echo DATABASE_URL="file:./dev.db"> ".env"
    )
) else (
    echo [1/5] Arquivo .env encontrado.
)

if not exist "node_modules" (
    echo [2/5] Instalando dependencias npm...
    call npm install
    if !errorlevel! neq 0 (
        echo [ERRO] Falha ao instalar dependencias.
        pause
        exit /b 1
    )
    echo [2.1/5] Instalando Chromium para exportacao de PDF...
    call npx playwright install chromium
) else (
    echo [2/5] Dependencias ja instaladas.
)

echo [3/5] Preparando banco de dados SQLite (Prisma)...
call npx prisma generate
if %errorlevel% neq 0 (
    echo [ERRO] Falha ao gerar Prisma Client.
    pause
    exit /b 1
)
call npx prisma db push --skip-generate
if %errorlevel% neq 0 (
    echo [ERRO] Falha ao criar/atualizar banco de dados.
    pause
    exit /b 1
)

if not exist ".next\BUILD_ID" (
    echo [4/5] Compilando aplicacao para producao...
    call npm run build
    if !errorlevel! neq 0 (
        echo [ERRO] Falha ao compilar a aplicacao.
        pause
        exit /b 1
    )
) else (
    echo [4/5] Build de producao ja encontrado.
)

echo [5/5] Iniciando Bulletin Studio em http://localhost:3010 ...
echo (Mantenha esta janela aberta enquanto estiver usando o sistema)
echo.

start "" cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:3010"
call npm run start -- -p 3010

pause
