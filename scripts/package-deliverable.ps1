<#
.SYNOPSIS
    Packages clean project source code into 01_ShopEZ_Project_Code.zip
    Excludes node_modules, private .env files, secrets, uploads, backup archives, and build outputs.
#>
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$ZipPath = Join-Path $Root "01_ShopEZ_Project_Code.zip"
$Stage = Join-Path $env:TEMP ("shopez_pkg_" + [Guid]::NewGuid().ToString("N"))

New-Item -ItemType Directory -Force -Path $Stage | Out-Null

$ExcludeDirs = @("node_modules", ".git", "dist", "coverage", "test-results", "playwright-report")
$ExcludeFiles = @(".env", ".env.local", "01_ShopEZ_Project_Code.zip")

try {
    Get-ChildItem -Path $Root -Recurse -Force | ForEach-Object {
        $rel = $_.FullName.Substring($Root.Length).TrimStart('\')
        $parts = $rel -split '\\'

        foreach ($ex in $ExcludeDirs) {
            if ($parts -contains $ex) { return }
        }
        if ($rel -like "database\backup\*.gz" -or $rel -like "database\backup\*.archive") { return }
        if ($rel -like "Server\uploads\*" -and $_.Name -ne ".gitkeep") { return }
        if (-not $_.PSIsContainer -and ($ExcludeFiles -contains $_.Name -or $_.Name -like "*.log")) { return }

        $dest = Join-Path $Stage $rel
        if ($_.PSIsContainer) {
            New-Item -ItemType Directory -Force -Path $dest | Out-Null
        } else {
            $parent = Split-Path -Parent $dest
            if (-not (Test-Path $parent)) { New-Item -ItemType Directory -Force -Path $parent | Out-Null }
            Copy-Item $_.FullName $dest -Force
        }
    }

    if (Test-Path $ZipPath) { Remove-Item $ZipPath -Force }
    Compress-Archive -Path "$Stage\*" -DestinationPath $ZipPath -CompressionLevel Optimal
    $sizeMb = [Math]::Round((Get-Item $ZipPath).Length / 1MB, 2)
    Write-Host "[OK] Packaged $ZipPath ($sizeMb MB)" -ForegroundColor Green
} finally {
    if (Test-Path $Stage) { Remove-Item $Stage -Recurse -Force -ErrorAction SilentlyContinue }
}
