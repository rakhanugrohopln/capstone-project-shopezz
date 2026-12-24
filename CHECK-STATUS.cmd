@echo off
title ShopEZ — Complete Stack & Public Status Check
cd /d "%~dp0"
echo ============================================================
echo   ShopEZ: One-Stop Shop for Online Purchases — Status Check
echo ============================================================
echo.
echo [1/4] Docker Desktop & ShopEZ Containers:
docker compose ps
echo.
powershell -NoProfile -Command "
$envMap = @{}
if (Test-Path .env) {
  Get-Content .env | ForEach-Object { if ($_ -match '^\s*([^#=]+)=(.*)$') { $envMap[$matches[1].Trim()] = $matches[2].Trim() } }
}
$cp = if ($envMap['CLIENT_PORT']) { $envMap['CLIENT_PORT'] } else { '5174' }
$sp = if ($envMap['SERVER_PORT']) { $envMap['SERVER_PORT'] } else { '8000' }
$pub = if ($envMap['PUBLIC_URL']) { $envMap['PUBLIC_URL'].TrimEnd('/') } else { 'https://shopez.rakhaproject.web.id' }

Write-Host '[2/4] Local Endpoints:' -ForegroundColor Cyan
try { $r = Invoke-WebRequest ('http://127.0.0.1:' + $cp) -UseBasicParsing -TimeoutSec 5; Write-Host ('  [OK] Frontend (127.0.0.1:' + $cp + '): HTTP ' + $r.StatusCode) -ForegroundColor Green } catch { Write-Host ('  [FAIL] Frontend: ' + $_) -ForegroundColor Red }
try { $h = Invoke-RestMethod ('http://127.0.0.1:' + $sp + '/api/health') -TimeoutSec 5; Write-Host ('  [OK] Backend (127.0.0.1:' + $sp + '/api/health): ' + $h.status + ' / DB=' + $h.database) -ForegroundColor Green } catch { Write-Host ('  [FAIL] Backend: ' + $_) -ForegroundColor Red }
try { $ph = Invoke-RestMethod ('http://127.0.0.1:' + $cp + '/api/health') -TimeoutSec 5; Write-Host ('  [OK] Reverse Proxy (/api/health): ' + $ph.status + ' / DB=' + $ph.database) -ForegroundColor Green } catch { Write-Host ('  [FAIL] Reverse Proxy: ' + $_) -ForegroundColor Red }

Write-Host '[3/4] Cloudflare Tunnel Process:' -ForegroundColor Cyan
$cf = Get-Process -Name 'cloudflared' -ErrorAction SilentlyContinue
if ($cf) { Write-Host ('  [OK] cloudflared running (PID: ' + (($cf.Id) -join ', ') + ')') -ForegroundColor Green } else { Write-Host '  [WARN] cloudflared not detected' -ForegroundColor Yellow }

Write-Host ('[4/4] Public Domain (' + $pub + '):') -ForegroundColor Cyan
try { $pr = Invoke-WebRequest $pub -UseBasicParsing -TimeoutSec 10; Write-Host ('  [OK] Public Site: HTTP ' + $pr.StatusCode) -ForegroundColor Green } catch { Write-Host ('  [FAIL] Public Site: ' + $_) -ForegroundColor Red }
try { $pa = Invoke-RestMethod ($pub + '/api/health') -TimeoutSec 10; Write-Host ('  [OK] Public API: ' + $pa.status + ' / DB=' + $pa.database) -ForegroundColor Green } catch { Write-Host ('  [FAIL] Public API: ' + $_) -ForegroundColor Red }
"
echo.
pause
