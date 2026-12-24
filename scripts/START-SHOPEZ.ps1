<#
.SYNOPSIS
    Starts ShopEZ: One-Stop Shop for Online Purchases on Windows using Docker Compose.
#>
param(
    [switch]$NoBrowser,
    [switch]$NoBuild
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ProjectRoot

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  ShopEZ: One-Stop Shop for Online Purchases" -ForegroundColor White
Write-Host "  Starting Local Docker Stack" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

# 1. Check Docker CLI and daemon
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] Docker CLI was not found. Please install Docker Desktop for Windows." -ForegroundColor Red
    exit 1
}

try {
    docker info *> $null
    if ($LASTEXITCODE -ne 0) { throw "Docker daemon unavailable" }
} catch {
    Write-Host "[ERROR] Docker Desktop is not running. Please start Docker Desktop and retry." -ForegroundColor Red
    exit 1
}

# 2. Ensure private local .env exists (without UTF-8 BOM)
$EnvPath = Join-Path $ProjectRoot ".env"
function New-RandomHex {
    param([int]$Bytes = 32)
    $buf = New-Object byte[] $Bytes
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($buf)
    return ($buf | ForEach-Object { "{0:x2}" -f $_ }) -join ""
}

function Test-PortInUse {
    param([int]$Port)
    $conn = Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue
    return [bool]$conn
}

function Find-FreePort {
    param([int]$Preferred, [int[]]$Fallbacks)
    if (-not (Test-PortInUse $Preferred)) { return $Preferred }
    foreach ($p in $Fallbacks) {
        if (-not (Test-PortInUse $p)) { return $p }
    }
    return $Preferred
}

$EnvMap = @{}
if (Test-Path $EnvPath) {
    Get-Content $EnvPath | ForEach-Object {
        if ($_ -match "^\s*([^#=]+)=(.*)$") {
            $EnvMap[$matches[1].Trim()] = $matches[2].Trim()
        }
    }
}

$ClientPort = if ($EnvMap.ContainsKey("CLIENT_PORT")) { [int]$EnvMap["CLIENT_PORT"] } else { 5174 }
$ServerPort = if ($EnvMap.ContainsKey("SERVER_PORT")) { [int]$EnvMap["SERVER_PORT"] } else { 8000 }
$MongoPort  = if ($EnvMap.ContainsKey("MONGO_PORT"))  { [int]$EnvMap["MONGO_PORT"] }  else { 27017 }
$MailUiPort = if ($EnvMap.ContainsKey("MAILPIT_UI_PORT")) { [int]$EnvMap["MAILPIT_UI_PORT"] } else { 8025 }
$MailSmtpPort = if ($EnvMap.ContainsKey("MAILPIT_SMTP_PORT")) { [int]$EnvMap["MAILPIT_SMTP_PORT"] } else { 1025 }
$PublicUrl = if ($EnvMap.ContainsKey("PUBLIC_URL")) { $EnvMap["PUBLIC_URL"].TrimEnd("/") } else { "https://shopez.rakhaproject.web.id" }

# Only check host port conflicts if ShopEZ containers are NOT already owning them
$RunningShopEz = (docker ps --filter "label=com.docker.compose.project=shopez" --format "{{.Names}}" 2>$null)
if (-not $RunningShopEz) {
    $ResolvedClient = Find-FreePort $ClientPort @(5174, 5175, 5176, 5180)
    if ($ResolvedClient -ne $ClientPort) {
        Write-Host "[INFO] Port $ClientPort is occupied by another application. Using port $ResolvedClient for ShopEZ Frontend." -ForegroundColor Yellow
        $ClientPort = $ResolvedClient
    }
    $ResolvedServer = Find-FreePort $ServerPort @(8001, 8002, 8080, 8081)
    if ($ResolvedServer -ne $ServerPort) {
        Write-Host "[INFO] Port $ServerPort is occupied by another application. Using port $ResolvedServer for ShopEZ Backend." -ForegroundColor Yellow
        $ServerPort = $ResolvedServer
    }
    $ResolvedMongo = Find-FreePort $MongoPort @(27018, 27019, 27020)
    if ($ResolvedMongo -ne $MongoPort) {
        Write-Host "[INFO] Port $MongoPort is occupied by another application. Using port $ResolvedMongo for ShopEZ MongoDB." -ForegroundColor Yellow
        $MongoPort = $ResolvedMongo
    }
    $ResolvedMailUi = Find-FreePort $MailUiPort @(8026, 8027, 8028)
    if ($ResolvedMailUi -ne $MailUiPort) {
        Write-Host "[INFO] Port $MailUiPort is occupied by another application. Using port $ResolvedMailUi for Mailpit." -ForegroundColor Yellow
        $MailUiPort = $ResolvedMailUi
    }
    $ResolvedMailSmtp = Find-FreePort $MailSmtpPort @(1026, 1027, 1028)
    if ($ResolvedMailSmtp -ne $MailSmtpPort) {
        $MailSmtpPort = $ResolvedMailSmtp
    }
}

if (-not (Test-Path $EnvPath)) {
    Write-Host "[INFO] Creating local .env configuration with generated session secrets..." -ForegroundColor Cyan
    $s1 = New-RandomHex 32
    $s2 = New-RandomHex 32
    $s3 = New-RandomHex 32
    $AdminUserInput = Read-Host "Enter initial administrator username (default: admin)"
    if (-not $AdminUserInput) { $AdminUserInput = "admin" }
    $SecureAdminPwd = Read-Host "Enter initial administrator password (hidden)" -AsSecureString
    $Bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($SecureAdminPwd)
    try { $PlainAdminPwd = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($Bstr) } finally { [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($Bstr) }
    $EscapedPwd = $PlainAdminPwd -replace '"', '\"'
    $content = @"
NODE_ENV=development
MONGO_DB_NAME=shopez_db
MONGO_PORT=$MongoPort
SERVER_PORT=$ServerPort
CLIENT_PORT=$ClientPort
FRONTEND_PORT=$ClientPort
BACKEND_PORT=$ServerPort
PUBLIC_URL=$PublicUrl
CLIENT_URL=$PublicUrl
VITE_API_BASE_URL=/api
MAILPIT_UI_PORT=$MailUiPort
MAILPIT_SMTP_PORT=$MailSmtpPort
SESSION_SECRET=$s1
GUEST_COOKIE_SECRET=$s2
CSRF_SECRET=$s3
SESSION_TTL_HOURS=12
COOKIE_SECURE=false
INITIAL_ADMIN_USERNAME=$AdminUserInput
INITIAL_ADMIN_PASSWORD="$EscapedPwd"
SMTP_HOST=shopez-mailpit
SMTP_PORT=1025
SMTP_SECURE=false
SMTP_FROM="ShopEZ Store <no-reply@shopez.local>"
DEFAULT_TIMEZONE=Asia/Jakarta
DEFAULT_CURRENCY=IDR
"@
    $PlainAdminPwd = $null
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($EnvPath, $content, $utf8NoBom)
}

# 3. Start Docker Compose stack
$ComposeArgs = @("compose", "up", "-d")
if (-not $NoBuild) { $ComposeArgs += "--build" }
Write-Host "[INFO] Starting ShopEZ containers (MongoDB, init, Mailpit, Server, Client)..." -ForegroundColor Cyan
& docker @ComposeArgs
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Docker Compose failed to start. Review output above." -ForegroundColor Red
    exit 1
}

# 4. Wait for Backend & Frontend Health Checks
$BackendUrl = "http://127.0.0.1:$ServerPort/api/health"
$FrontendUrl = "http://localhost:$ClientPort"
Write-Host "[INFO] Waiting for backend health check at $BackendUrl ..." -ForegroundColor Cyan

$healthy = $false
for ($i = 0; $i -lt 45; $i++) {
    try {
        $resp = Invoke-RestMethod -Uri $BackendUrl -TimeoutSec 3 -ErrorAction Stop
        if ($resp.status -eq "ok") {
            $healthy = $true
            break
        }
    } catch { }
    Start-Sleep -Seconds 2
}

if (-not $healthy) {
    Write-Host "[ERROR] Backend health check timed out. Inspect logs with: docker compose logs shopez-server" -ForegroundColor Red
    exit 1
}

$feReady = $false
for ($i = 0; $i -lt 30; $i++) {
    try {
        $r = Invoke-WebRequest -Uri $FrontendUrl -UseBasicParsing -TimeoutSec 3 -ErrorAction Stop
        if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 400) {
            $feReady = $true
            break
        }
    } catch { }
    Start-Sleep -Seconds 2
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
Write-Host "  ShopEZ is UP and RUNNING!" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green
Write-Host "  Storefront URL      : $FrontendUrl" -ForegroundColor White
Write-Host "  Administrator Login : $FrontendUrl/admin/login" -ForegroundColor White
Write-Host "  Public Domain       : $PublicUrl" -ForegroundColor White
Write-Host "  Public Admin Login  : $PublicUrl/admin/login" -ForegroundColor White
Write-Host "  Backend API         : http://localhost:$ServerPort" -ForegroundColor White
Write-Host "  API Health Check    : http://localhost:$ServerPort/api/health" -ForegroundColor White
Write-Host "  MongoDB Endpoint    : 127.0.0.1:$MongoPort (shopez_db)" -ForegroundColor White
Write-Host "  Mailpit Inbox       : http://localhost:$MailUiPort" -ForegroundColor White
Write-Host "============================================================" -ForegroundColor Green

if (-not $NoBrowser -and $feReady) {
    Start-Process $FrontendUrl
}
