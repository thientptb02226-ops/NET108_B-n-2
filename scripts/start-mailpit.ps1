# Local development inbox only: this service captures email and never relays it.
param([switch]$Foreground)
$ErrorActionPreference='Stop'
function Test-Mailpit {
    try {
        $info=Invoke-RestMethod 'http://127.0.0.1:8025/api/v1/info' -TimeoutSec 2
        return [bool]($info.Version -and (Get-NetTCPConnection -LocalPort 1025 -State Listen -ErrorAction SilentlyContinue))
    } catch {return $false}
}
if (Test-Mailpit) {Write-Output 'Mailpit ready: http://localhost:8025 (SMTP localhost:1025)';return}
if (Get-NetTCPConnection -LocalPort 1025,8025 -State Listen -ErrorAction SilentlyContinue) {
    throw 'Port 1025 or 8025 is already in use by a different or unhealthy service.'
}
if ($env:MP_SMTP_RELAY_CONFIG -or $env:MP_SMTP_FORWARD_CONFIG) {
    throw 'This helper requires local capture only; remove SMTP relay/forward configuration first.'
}
if ($env:PROCESSOR_ARCHITECTURE -ne 'AMD64') {throw 'This helper currently supports Windows x64 only.'}
$version='v1.34.1'
$sha256='6a562cb4d37d5806fa024e0614de7513e0b132934d47bd9b249bed1ff31eced3'
$root=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$directory=Join-Path $root ".artifacts/tools/mailpit/$version"
New-Item -ItemType Directory -Path $directory -Force|Out-Null
$archive=Join-Path $directory 'mailpit-windows-amd64.zip'
if (-not (Test-Path -LiteralPath $archive)) {
    Invoke-WebRequest "https://github.com/axllent/mailpit/releases/download/$version/mailpit-windows-amd64.zip" -OutFile $archive -UseBasicParsing
}
if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant() -ne $sha256) {
    throw 'Mailpit download checksum mismatch. Do not execute the archive.'
}
Expand-Archive -LiteralPath $archive -DestinationPath $directory -Force
$binary=Join-Path $directory 'mailpit.exe'
if (-not (Test-Path -LiteralPath $binary)) {throw 'Verified Mailpit archive did not contain mailpit.exe.'}
$arguments=@('--listen','127.0.0.1:8025','--smtp','127.0.0.1:1025','--disable-version-check')
if ($Foreground) {& $binary @arguments;return}
$service=Start-Process -FilePath $binary -ArgumentList $arguments -WorkingDirectory $directory -WindowStyle Hidden -PassThru `
    -RedirectStandardOutput (Join-Path $directory 'mailpit.out.log') -RedirectStandardError (Join-Path $directory 'mailpit.err.log')
for ($attempt=0;$attempt -lt 30;$attempt++) {
    if (Test-Mailpit) {Write-Output 'Mailpit ready: http://localhost:8025 (SMTP localhost:1025)';return}
    if ($service.HasExited) {throw 'Mailpit exited. Inspect its local .artifacts/tools/mailpit logs.'}
    Start-Sleep -Milliseconds 200
}
throw 'Mailpit did not become ready. Inspect its local .artifacts/tools/mailpit logs.'
