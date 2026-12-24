@echo off
title ShopEZ — Database Backup
cd /d "%~dp0"
for /f "tokens=2 delims==" %%I in ('wmic os get localdatetime /value') do set dt=%%I
set STAMP=%dt:~0,8%_%dt:~8,6%
if not exist "database\backup" mkdir "database\backup"
echo Creating MongoDB backup for shopez_db...
docker exec shopez-mongodb mongodump --db shopez_db --archive=/tmp/shopez_%STAMP%.archive --gzip
if errorlevel 1 (
    echo [ERROR] Backup failed. Is shopez-mongodb running?
    pause
    exit /b 1
)
docker cp shopez-mongodb:/tmp/shopez_%STAMP%.archive "database\backup\shopez_%STAMP%.archive.gz"
docker exec shopez-mongodb rm -f /tmp/shopez_%STAMP%.archive
echo [OK] Backup saved to database\backup\shopez_%STAMP%.archive.gz
pause
