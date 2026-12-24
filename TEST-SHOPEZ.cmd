@echo off
title ShopEZ — Automated Test Suite
cd /d "%~dp0"
echo Running ShopEZ Backend Integration Tests...
call npm --prefix Server test
if errorlevel 1 (
    echo [ERROR] Backend tests failed.
    pause
    exit /b 1
)
echo.
echo Running ShopEZ Frontend Unit Tests...
call npm --prefix Client test
if errorlevel 1 (
    echo [ERROR] Frontend tests failed.
    pause
    exit /b 1
)
echo.
echo Running ShopEZ End-to-End Playwright Tests...
call npx playwright test
if errorlevel 1 (
    echo [ERROR] E2E tests failed.
    pause
    exit /b 1
)
echo.
echo [OK] All ShopEZ test suites passed!
pause
