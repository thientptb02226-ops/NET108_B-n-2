$ErrorActionPreference = 'Stop'
$project = Join-Path $PSScriptRoot '..\src\Net108Khai.Api'
$database = 'net108khai_expirytest_' + [guid]::NewGuid().ToString('N').Substring(0, 12)
$baseUrl = 'http://127.0.0.1:18099'
$email = "$database@example.test"
$password = 'Expiry!Aa1' + [guid]::NewGuid().ToString('N')
$stdout = Join-Path $env:TEMP "$database.out"
$stderr = Join-Path $env:TEMP "$database.err"
$apiProcess = $null
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:ConnectionStrings__Commerce = "Server=(localdb)\MSSQLLocalDB;Database=$database;Trusted_Connection=True;TrustServerCertificate=True"
$env:Demo__SeedProducts = 'false'
$env:Bootstrap__AdminEmail = $email
$env:Bootstrap__AdminPassword = $password

try {
    & dotnet run --project $project -c Release --no-build --no-launch-profile -- --migrate | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Migration failed' }
    & dotnet run --project $project -c Release --no-build --no-launch-profile -- --bootstrap-admin | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Admin setup failed' }
    $dll = Join-Path $project 'bin\Release\net10.0\Net108Khai.Api.dll'
    $apiProcess = Start-Process dotnet -ArgumentList @($dll, '--urls', $baseUrl) -WorkingDirectory $project -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdout -RedirectStandardError $stderr
    $ready = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        try { $ready = (Invoke-RestMethod "$baseUrl/health/ready").status -eq 'ready'; if ($ready) { break } }
        catch { Start-Sleep -Milliseconds 500 }
    }
    if (-not $ready) { throw 'API did not become ready' }
    $login = Invoke-RestMethod "$baseUrl/api/v1/auth/login" -Method Post -ContentType 'application/json' -Body (@{ email = $email; password = $password } | ConvertTo-Json)
    if ($login.expiresIn -ne 900) { throw 'Expected configured access token lifetime of 900 seconds' }
    $headers = @{ Authorization = "Bearer $($login.accessToken)" }
    if ((Invoke-WebRequest "$baseUrl/api/v1/auth/me" -Headers $headers -UseBasicParsing).StatusCode -ne 200) { throw 'Fresh token was rejected' }
    $deadline = [DateTimeOffset]::UtcNow.AddSeconds($login.expiresIn + 2)
    "Verified fresh access token; waiting for actual 900-second expiration at $($deadline.ToString('o'))"
    while ([DateTimeOffset]::UtcNow -lt $deadline) {
        if ($apiProcess.HasExited) { throw 'API exited while waiting for token expiration' }
        if ((Invoke-RestMethod "$baseUrl/health/ready").status -ne 'ready') { throw 'API lost DB readiness' }
        $remaining = [Math]::Ceiling(($deadline - [DateTimeOffset]::UtcNow).TotalSeconds)
        "Expiry check running; remaining seconds: $remaining"
        Start-Sleep -Seconds ([Math]::Min(30, [Math]::Max(1, $remaining)))
    }
    try {
        Invoke-WebRequest "$baseUrl/api/v1/auth/me" -Headers $headers -UseBasicParsing | Out-Null
        throw 'Expired access token was accepted'
    } catch {
        if (-not $_.Exception.Response -or [int]$_.Exception.Response.StatusCode -ne 401) { throw }
    }
    $refresh = Invoke-RestMethod "$baseUrl/api/v1/auth/refresh" -Method Post -ContentType 'application/json' -Body (@{ refreshToken = $login.refreshToken } | ConvertTo-Json)
    if ((Invoke-WebRequest "$baseUrl/api/v1/auth/me" -Headers @{ Authorization = "Bearer $($refresh.accessToken)" } -UseBasicParsing).StatusCode -ne 200) { throw 'Fresh token from refresh was rejected' }
    'PASS: actual 15-minute access token expiration returns 401; valid refresh restores authenticated access'
}
finally {
    if ($apiProcess -and -not $apiProcess.HasExited) { Stop-Process -Id $apiProcess.Id -Force }
    if ($database -match '^net108khai_expirytest_[a-f0-9]{12}$') {
        $pipeName = (sqllocaldb info MSSQLLocalDB | Select-String 'Instance pipe name:' | ForEach-Object { $_.ToString().Split(':', 2)[1].Trim() })
        if ($pipeName) { & sqlcmd -S $pipeName -E -Q "IF DB_ID(N'$database') IS NOT NULL BEGIN ALTER DATABASE [$database] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [$database] END" | Out-Null }
    }
    Remove-Item -LiteralPath $stdout, $stderr -ErrorAction SilentlyContinue
}
