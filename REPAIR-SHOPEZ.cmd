@echo off
title ShopEZ — Safe Rebuild & Repair
cd /d "%~dp0"
echo ============================================================
echo   ShopEZ Safe Repair & Rebuild (Preserves MongoDB & Uploads)
echo ============================================================
echo.
echo [1/4] Validating Docker Compose configuration...
docker compose config --quiet
if errorlevel 1 (
    echo [ERROR] compose.yaml validation failed.
    pause
    exit /b 1
)
echo [2/4] Rebuilding and recreating shopez-server and shopez-client...
docker compose up -d --build shopez-server shopez-client
if errorlevel 1 (
    echo [ERROR] Failed to rebuild ShopEZ containers.
    pause
    exit /b 1
)
echo [3/4] Waiting for services to pass health checks...
timeout /t 8 /nobreak >nul
echo [4/4] Running status check...
call "%~dp0CHECK-STATUS.cmd"
