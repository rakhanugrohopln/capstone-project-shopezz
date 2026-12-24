@echo off
title ShopEZ: One-Stop Shop for Online Purchases — Startup
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\START-SHOPEZ.ps1"
if errorlevel 1 (
    echo.
    echo [ERROR] ShopEZ failed to start. See messages above.
    pause
    exit /b 1
)
echo.
pause
