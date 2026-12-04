$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$apiProject = Join-Path $root 'src\Net108Khai.Api\Net108Khai.Api.csproj'
$apiDir = Split-Path -Parent $apiProject
$apiDll = Join-Path $apiDir 'bin\Debug\net10.0\Net108Khai.Api.dll'
$frontend = Join-Path $root 'Chatbot-Frontend'
$apiProcess = $null

if (-not (Test-Path -LiteralPath $apiProject) -or -not (Test-Path -LiteralPath (Join-Path $frontend 'package.json'))) {
    throw 'Khong tim thay source Net108Khai trong thu muc du an.'
}
foreach ($command in @('sqllocaldb', 'dotnet', 'npm.cmd')) {
    if (-not (Get-Command $command -ErrorAction SilentlyContinue)) { throw "Thieu cong cu: $command" }
}

& sqllocaldb start MSSQLLocalDB | Out-Host
if ($LASTEXITCODE -ne 0) { throw 'Khong khoi dong duoc SQL Server LocalDB.' }

& (Join-Path $PSScriptRoot 'start-mailpit.ps1')

try {
    $apiReady = try { (Invoke-RestMethod 'http://localhost:5274/health/ready' -TimeoutSec 2).status -eq 'ready' } catch { $false }
    if (-not $apiReady) {
        $env:ASPNETCORE_ENVIRONMENT = 'Development'
        $env:Demo__SeedProducts = 'true'
        & dotnet run --project $apiProject --launch-profile http -- --migrate
        Remove-Item Env:Demo__SeedProducts -ErrorAction SilentlyContinue
        if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $apiDll)) { throw 'Migration hoac build API that bai.' }

        $logDir = Join-Path $root 'data\logs'
        New-Item -ItemType Directory -Path $logDir -Force | Out-Null
        $apiProcess = Start-Process -FilePath (Get-Command dotnet).Source `
            -ArgumentList @($apiDll, '--urls', 'http://localhost:5274') `
            -WorkingDirectory $apiDir -WindowStyle Hidden -PassThru `
            -RedirectStandardOutput (Join-Path $logDir 'commerce-api.out.log') `
            -RedirectStandardError (Join-Path $logDir 'commerce-api.err.log')

        $apiReady = $false
        for ($attempt = 0; $attempt -lt 45; $attempt++) {
            if ($apiProcess.HasExited) { break }
            Start-Sleep -Seconds 1
            $apiReady = try { (Invoke-RestMethod 'http://localhost:5274/health/ready' -TimeoutSec 2).status -eq 'ready' } catch { $false }
            if ($apiReady) { break }
        }
        if (-not $apiReady) { throw "API khong san sang. Xem log: $logDir" }
    }

    if (-not (Test-Path -LiteralPath (Join-Path $frontend 'node_modules\.bin\vite.cmd'))) {
        Push-Location $frontend
        try { & npm.cmd ci; if ($LASTEXITCODE -ne 0) { throw 'Cai package frontend that bai.' } }
        finally { Pop-Location }
    }

    Write-Host 'Mo web tai http://localhost:3000 (Ctrl+C de dung).'
    Push-Location $frontend
    try { & npm.cmd run dev -- --strictPort }
    finally { Pop-Location }
}
finally {
    if ($apiProcess -and -not $apiProcess.HasExited) { Stop-Process -Id $apiProcess.Id }
}
