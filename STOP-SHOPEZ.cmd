@echo off
title ShopEZ — Stop Services
cd /d "%~dp0"
echo Stopping ShopEZ containers (MongoDB volumes and uploaded media are preserved)...
docker compose stop
if errorlevel 1 (
    echo [ERROR] Failed to stop ShopEZ services.
    pause
    exit /b 1
)
echo [OK] ShopEZ services stopped. All database data and uploaded images remain intact.
pause
