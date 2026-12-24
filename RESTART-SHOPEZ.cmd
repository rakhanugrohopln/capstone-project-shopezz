@echo off
title ShopEZ — Restart Services
cd /d "%~dp0"
echo Restarting ShopEZ services...
docker compose stop
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\START-SHOPEZ.ps1" -NoBuild
if errorlevel 1 (
    echo [ERROR] Restart encountered an error.
    pause
    exit /b 1
)
pause
