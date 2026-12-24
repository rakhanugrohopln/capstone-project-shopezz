@echo off
title ShopEZ — Cloudflare Tunnel & Public Status Check
cd /d "%~dp0"
echo ============================================================
echo   ShopEZ Cloudflare Tunnel & Public Accessibility Check
echo ============================================================
echo.
powershell -NoProfile -Command "
Write-Host '--- 1. cloudflared Process ---' -ForegroundColor Cyan
$procs = Get-Process -Name 'cloudflared' -ErrorAction SilentlyContinue
if ($procs) {
  $procs | Select-Object Id, ProcessName, StartTime | Format-Table -AutoSize
} else {
  Write-Host '[WARN] cloudflared process not currently detected.' -ForegroundColor Yellow
}

Write-Host '--- 2. DNS Resolution (shopez.rakhaproject.web.id) ---' -ForegroundColor Cyan
try { Resolve-DnsName shopez.rakhaproject.web.id -ErrorAction Stop | Select-Object Name, Type, IPAddress | Format-Table -AutoSize } catch { Write-Host '[FAIL] DNS error:' $_ -ForegroundColor Red }

Write-Host '--- 3. Local Origin (http://127.0.0.1:5174) ---' -ForegroundColor Cyan
try { $l = Invoke-WebRequest 'http://127.0.0.1:5174' -UseBasicParsing -TimeoutSec 5; Write-Host '[OK] Local Frontend HTTP:' $l.StatusCode -ForegroundColor Green } catch { Write-Host '[FAIL] Local Frontend:' $_ -ForegroundColor Red }
try { $lh = Invoke-RestMethod 'http://127.0.0.1:5174/api/health' -TimeoutSec 5; Write-Host '[OK] Local Proxy Health:' $lh.status '/ DB:' $lh.database -ForegroundColor Green } catch { Write-Host '[FAIL] Local Proxy Health:' $_ -ForegroundColor Red }

Write-Host '--- 4. Public Domain (https://shopez.rakhaproject.web.id) ---' -ForegroundColor Cyan
try { $p = Invoke-WebRequest 'https://shopez.rakhaproject.web.id' -UseBasicParsing -TimeoutSec 10; Write-Host '[OK] Public Frontend HTTP:' $p.StatusCode -ForegroundColor Green } catch { Write-Host '[FAIL] Public Frontend:' $_ -ForegroundColor Red }
try { $ph = Invoke-RestMethod 'https://shopez.rakhaproject.web.id/api/health' -TimeoutSec 10; Write-Host '[OK] Public API Health:' $ph.status '/ DB:' $ph.database -ForegroundColor Green } catch { Write-Host '[FAIL] Public API Health:' $_ -ForegroundColor Red }
"
echo.
pause
