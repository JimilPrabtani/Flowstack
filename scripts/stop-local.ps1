<#
.SYNOPSIS
    Stops the local Flowstack Store website on this PC.

.DESCRIPTION
    Runs docker compose down in projects/boutique-microservices.
    By default your local database data is KEPT, so the next start
    remembers your registered accounts and orders.
    Use -Reset to also DELETE the database volume (full fresh start).

.EXAMPLE
    .\scripts\stop-local.ps1            # stop, keep data
    .\scripts\stop-local.ps1 -Reset     # stop and delete local data
#>
[CmdletBinding()]
param([switch]$Reset)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$appDir   = Join-Path $repoRoot 'projects\boutique-microservices'

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host "Docker not found - nothing to stop." -ForegroundColor Yellow
    exit 0
}
Push-Location $appDir
try {
    if ($Reset) {
        Write-Host "Stopping containers and DELETING local database volume..." -ForegroundColor Yellow
        docker compose down -v
    } else {
        Write-Host "Stopping containers (your local data is kept)..."
        docker compose down
    }
    if ($LASTEXITCODE -ne 0) { throw "docker compose down failed - see errors above" }
} finally { Pop-Location }

Write-Host ""
Write-Host "Stopped. Start again any time with:  .\scripts\start-local.ps1 -OpenBrowser" -ForegroundColor Green
if (-not $Reset) {
    Write-Host "To wipe local data too, run:        .\scripts\stop-local.ps1 -Reset"
}
