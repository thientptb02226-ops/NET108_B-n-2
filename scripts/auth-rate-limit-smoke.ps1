$ErrorActionPreference = 'Stop'
$project = Join-Path $PSScriptRoot '..\src\Net108Khai.Api'
$database = 'net108khai_authlimit_' + [guid]::NewGuid().ToString('N').Substring(0, 12)
$baseUrl = 'http://127.0.0.1:18092'
$stdoutPath = Join-Path $env:TEMP "$database-out.log"
$stderrPath = Join-Path $env:TEMP "$database-err.log"
$apiProcess = $null
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:ConnectionStrings__Commerce = "Server=(localdb)\MSSQLLocalDB;Database=$database;Trusted_Connection=True;TrustServerCertificate=True"
$env:Demo__SeedProducts = 'false'

function Get-Status([string]$url, [string]$method, [string]$body = '') {
    try {
        $args = @{ Uri = $url; Method = $method; UseBasicParsing = $true }
        if ($body) { $args.ContentType = 'application/json'; $args.Body = $body }
        return [int](Invoke-WebRequest @args).StatusCode
    } catch {
        if (-not $_.Exception.Response) { throw }
        return [int]$_.Exception.Response.StatusCode
    }
}

try {
    & dotnet run --project $project -c Release --no-build --no-launch-profile -- --migrate | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Migration failed' }
    $dll = Join-Path $project 'bin\Release\net10.0\Net108Khai.Api.dll'
    $apiProcess = Start-Process -FilePath dotnet -ArgumentList @($dll, '--urls', $baseUrl) -WorkingDirectory $project -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath
    $ready = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        try { $ready = (Invoke-RestMethod "$baseUrl/health/ready").status -eq 'ready'; if ($ready) { break } }
        catch { Start-Sleep -Milliseconds 500 }
    }
    if (-not $ready) { throw 'API did not become ready' }
    for ($i = 0; $i -lt 10; $i++) {
        $status = Get-Status "$baseUrl/api/v1/auth/me" 'GET'
        if ($status -ne 401) { throw "Session check $i returned $status instead of 401" }
    }
    $loginBody = '{"email":"missing@example.test","password":"Incorrect-1!"}'
    $loginStatus = Get-Status "$baseUrl/api/v1/auth/login" 'POST' $loginBody
    if ($loginStatus -eq 429) { throw 'Login was blocked by prior session checks (429 Too Many Requests)' }
    if ($loginStatus -ne 401) { throw "Expected invalid login to return 401; got $loginStatus" }
    for ($i = 0; $i -lt 9; $i++) {
        $status = Get-Status "$baseUrl/api/v1/auth/login" 'POST' $loginBody
        if ($status -ne 401) { throw "Login attempt $i returned $status instead of 401" }
    }
    $limitedStatus = Get-Status "$baseUrl/api/v1/auth/login" 'POST' $loginBody
    if ($limitedStatus -ne 429) { throw "Expected repeated logins to return 429; got $limitedStatus" }
    "PASS: session checks do not exhaust login limit; repeated logins remain rate limited"
}
finally {
    if ($apiProcess -and -not $apiProcess.HasExited) { Stop-Process -Id $apiProcess.Id -Force }
    if ($database -match '^net108khai_authlimit_[a-f0-9]{12}$') {
        $pipeName = (sqllocaldb info MSSQLLocalDB | Select-String 'Instance pipe name:' | ForEach-Object { $_.ToString().Split(':', 2)[1].Trim() })
        if ($pipeName) { & sqlcmd -S $pipeName -E -Q "IF DB_ID(N'$database') IS NOT NULL BEGIN ALTER DATABASE [$database] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [$database] END" | Out-Null }
    }
    Remove-Item -LiteralPath $stdoutPath, $stderrPath -ErrorAction SilentlyContinue
}
