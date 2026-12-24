<#
.SYNOPSIS
    Starts the Flowstack Store website on this PC (local only, no AWS cost).

.DESCRIPTION
    One-command local deployment for Windows:
      1. Checks Docker is installed and running (starts Docker Desktop if found)
      2. Creates .env with strong secrets if it is missing or still placeholder
      3. Builds the frontend and APIs inside Docker and waits for readiness
      4. Prints the URLs you can open in your browser

    ASCII only on purpose: Windows PowerShell 5.1 can mis-read UTF-8 dashes.

.EXAMPLE
    .\scripts\start-local.ps1
    .\scripts\start-local.ps1 -OpenBrowser
    .\scripts\start-local.ps1 -RebuildFrontend -OpenBrowser
    .\scripts\start-local.ps1 -Reset          # wipe DB volume first (full reset)

.NOTES
    Double-click alternative: start-local.bat in the repo root.
    Stop the site with: .\scripts\stop-local.ps1   (keeps your data)
#>

[CmdletBinding()]
param(
    [switch]$Reset,
    [switch]$RebuildFrontend,
    [switch]$OpenBrowser,
    [int]$TimeoutSeconds = 240
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$appDir   = Join-Path $repoRoot 'projects\boutique-microservices'
$envFile  = Join-Path $appDir '.env'
$envExample = Join-Path $appDir '.env.example'

function Step($msg) { Write-Host ""; Write-Host "==> $msg" -ForegroundColor Cyan }
function Ok($msg)   { Write-Host "    OK: $msg" -ForegroundColor Green }
function Warn($msg) { Write-Host "    ! $msg" -ForegroundColor Yellow }

# ---------------------------------------------------------------------------
Step "1/3  Checking Docker (needed to run the website on your PC)"
# ---------------------------------------------------------------------------
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host "Docker is not installed or not on PATH." -ForegroundColor Red
    Write-Host "Install Docker Desktop, then run this script again:"
    Write-Host "  https://www.docker.com/products/docker-desktop/"
    exit 1
}
Ok "Docker command found: $(docker --version)"

function Test-DockerReady {
    # Continue, not Stop: with $ErrorActionPreference='Stop' PowerShell 5.1
    # turns Docker's "daemon not running" stderr into a terminating error
    # instead of letting us check $LASTEXITCODE and wait/retry.
    $old = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        docker info --format '{{.ServerVersion}}' 2>$null | Out-Null
        return ($LASTEXITCODE -eq 0)
    } finally {
        $ErrorActionPreference = $old
    }
}

if (-not (Test-DockerReady)) {
    Warn "Docker Desktop is not running yet. Trying to start it for you..."
    $dockerDesktop = 'C:\Program Files\Docker\Docker\Docker Desktop.exe'
    if (Test-Path $dockerDesktop) {
        Start-Process -FilePath $dockerDesktop | Out-Null
        $deadline = (Get-Date).AddSeconds(120)
        while ((Get-Date) -lt $deadline) {
            Start-Sleep -Seconds 5
            if (Test-DockerReady) { break }
            Write-Host "    waiting for Docker..."
        }
    }
    if (-not (Test-DockerReady)) {
        Write-Host ""
        Write-Host "Docker is still not ready." -ForegroundColor Red
        Write-Host "Please open Docker Desktop from the Start menu, wait until"
        Write-Host "the whale icon stops moving, then run this script again."
        exit 1
    }
}
Ok "Docker is running (server $(docker info --format '{{.ServerVersion}}'))"

# ---------------------------------------------------------------------------
Step "2/3  Checking your private settings file (.env)"
# ---------------------------------------------------------------------------
$needsEnv = $false
if (-not (Test-Path $envExample)) { throw "Missing template: $envExample" }
if (-not (Test-Path $envFile)) {
    Warn ".env not found - creating it with fresh random secrets."
    $needsEnv = $true
} elseif (Select-String -Path $envFile -Pattern 'CHANGE_ME' -Quiet) {
    Warn ".env still contains CHANGE_ME placeholders - regenerating secrets."
    $needsEnv = $true
}
if ($needsEnv) {
    $setup = Join-Path $repoRoot 'scripts\setup-local-env.ps1'
    if ($needsEnv -and (Test-Path $envFile)) {
        & $setup -Force
    } else {
        & $setup
    }
}
if (-not (Test-Path $envFile)) { throw ".env was not created. Aborting." }
Ok ".env is ready (secrets stay on your PC, never committed)"

# ---------------------------------------------------------------------------
Step "3/3  Building and starting Docker Compose services"
Push-Location $appDir
try {
    if ($Reset) {
        Warn "-Reset set: removing the local database and monitoring volumes."
        docker compose down -v
        if ($LASTEXITCODE -ne 0) { throw "docker compose down failed" }
    }
    if ($RebuildFrontend) {
        docker compose build --no-cache frontend
        if ($LASTEXITCODE -ne 0) { throw "Frontend image build failed" }
    }
    docker compose up --build --wait --wait-timeout $TimeoutSeconds
    if ($LASTEXITCODE -ne 0) { throw "The stack failed to become ready. Run docker compose logs in $appDir." }
    docker compose ps
} finally { Pop-Location }

Write-Host ""
Write-Host "Your local storefront is ready." -ForegroundColor Green
Write-Host "  Store (open this) : http://localhost:3000"
Write-Host "  Register account  : http://localhost:3000/register   (password 12+ characters)"
Write-Host "  API gateway       : http://localhost:3001/healthz"
Write-Host "  Grafana           : http://localhost:3007   (admin / password in .env: GRAFANA_ADMIN_PASSWORD)"
Write-Host "  Prometheus        : http://localhost:9090"
Write-Host ""
Write-Host "  Stop the site     : .\scripts\stop-local.ps1    (or double-click stop-local.bat)"
Write-Host "  View logs         : cd projects\boutique-microservices ; docker compose logs -f"
Write-Host ""

if ($OpenBrowser) {
    Start-Process 'http://localhost:3000'
    Write-Host "Opened http://localhost:3000 in your default browser." -ForegroundColor Green
}
