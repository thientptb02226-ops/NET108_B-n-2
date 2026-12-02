$ErrorActionPreference = 'Stop'
$project = Join-Path $PSScriptRoot '..\src\Net108Khai.Api'
$database = 'net108khai_codetest_' + [guid]::NewGuid().ToString('N').Substring(0, 12)
$baseUrl = 'http://127.0.0.1:18096'
$email = "$database@example.test"
$password = 'Codes!Aa1' + [guid]::NewGuid().ToString('N')
$newPassword = 'Changed!Aa1' + [guid]::NewGuid().ToString('N')
$lastPassword = 'Last!Aa1' + [guid]::NewGuid().ToString('N')
$stdout = Join-Path $env:TEMP "$database.out"
$stderr = Join-Path $env:TEMP "$database.err"
$smtpOut = Join-Path $env:TEMP "$database-smtp.out"
$smtpErr = Join-Path $env:TEMP "$database-smtp.err"
$apiProcess = $null
$smtpProcess = $null
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:ConnectionStrings__Commerce = "Server=(localdb)\MSSQLLocalDB;Database=$database;Trusted_Connection=True;TrustServerCertificate=True"
$env:Demo__SeedProducts = 'false'
$env:Smtp__Host = '127.0.0.1'
$env:Smtp__Port = '18097'
$env:Smtp__From = 'no-reply@example.test'
$env:Smtp__EnableSsl = 'false'

function Start-Api {
    if ($script:apiProcess -and -not $script:apiProcess.HasExited) {
        Stop-Process -Id $script:apiProcess.Id -Force
        Wait-Process -Id $script:apiProcess.Id -ErrorAction SilentlyContinue
    }
    $dll = Join-Path $project 'bin\Release\net10.0\Net108Khai.Api.dll'
    $script:apiProcess = Start-Process dotnet -ArgumentList @($dll, '--urls', $baseUrl) -WorkingDirectory $project -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdout -RedirectStandardError $stderr
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        try { if ((Invoke-RestMethod "$baseUrl/health/ready").status -eq 'ready') { return } }
        catch { Start-Sleep -Milliseconds 500 }
    }
    throw 'API did not become ready'
}

function Assert-Status([string]$route, [int]$expected, [hashtable]$body, [hashtable]$headers = @{}) {
    try {
        $response = Invoke-WebRequest "$baseUrl$route" -Method Post -Headers $headers -ContentType 'application/json' -Body ($body | ConvertTo-Json) -UseBasicParsing
        $actual = [int]$response.StatusCode
    } catch {
        if (-not $_.Exception.Response) { throw }
        $actual = [int]$_.Exception.Response.StatusCode
    }
    if ($actual -ne $expected) { throw "Expected $expected, got ${actual}: $route" }
}

function Read-Code {
    $code = (Invoke-RestMethod "http://127.0.0.1:18098/?email=$email").code
    if ($code -notmatch '^[0-9]{6}$') { throw 'SMTP email did not contain a six-digit code' }
    return $code
}

try {
    & dotnet run --project $project -c Release --no-build --no-launch-profile -- --migrate | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Migration failed' }
    $pipeName = (sqllocaldb info MSSQLLocalDB | Select-String 'Instance pipe name:' | ForEach-Object { $_.ToString().Split(':', 2)[1].Trim() })
    $smtpProcess = Start-Process python -ArgumentList @('email-code-smtp-stub.py', '18097', '18098') -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput $smtpOut -RedirectStandardError $smtpErr
    Start-Api
    Assert-Status '/api/v1/auth/register' 200 @{ email = $email; password = $password }
    $firstCode = Read-Code
    Assert-Status '/api/v1/auth/login' 401 @{ email = $email; password = $password }
    $wrongCode = if ($firstCode[0] -eq '0') { '1' + $firstCode.Substring(1) } else { '0' + $firstCode.Substring(1) }
    Assert-Status '/api/v1/auth/confirm-email-code' 400 @{ email = $email; code = $wrongCode }
    & sqlcmd -S $pipeName -d $database -E -b -Q "UPDATE [commerce].[EmailCodeChallenges] SET ExpiresAt=DATEADD(second,-1,SYSDATETIMEOFFSET()) WHERE Purpose='confirm_email' AND ConsumedAt IS NULL" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Confirmation expiry fixture failed' }
    Assert-Status '/api/v1/auth/confirm-email-code' 400 @{ email = $email; code = $firstCode }
    Assert-Status '/api/v1/auth/resendConfirmationEmail' 200 @{ email = $email }
    $confirmCode = Read-Code
    Assert-Status '/api/v1/auth/confirm-email-code' 400 @{ email = $email; code = $firstCode }
    Assert-Status '/api/v1/auth/confirm-email-code' 200 @{ email = $email; code = $confirmCode }
    Assert-Status '/api/v1/auth/confirm-email-code' 400 @{ email = $email; code = $confirmCode }
    $login = Invoke-RestMethod "$baseUrl/api/v1/auth/login" -Method Post -ContentType 'application/json' -Body (@{ email = $email; password = $password } | ConvertTo-Json)
    Assert-Status '/api/v1/auth/forgotPassword' 200 @{ email = $email }
    $resetCode = Read-Code
    Start-Api # Code and Data Protection keys must survive restart; each phase stays below the auth rate limit.
    Assert-Status '/api/v1/auth/resetPassword' 400 @{ email = 'missing@example.test'; resetCode = $resetCode; newPassword = $newPassword }
    Assert-Status '/api/v1/auth/resetPassword' 400 @{ email = $email; resetCode = $resetCode; newPassword = 'weak' }
    Assert-Status '/api/v1/auth/resetPassword' 200 @{ email = $email; resetCode = $resetCode; newPassword = $newPassword }
    Assert-Status '/api/v1/auth/resetPassword' 400 @{ email = $email; resetCode = $resetCode; newPassword = $password }
    Assert-Status '/api/v1/auth/login' 401 @{ email = $email; password = $password }
    Assert-Status '/api/v1/auth/login' 200 @{ email = $email; password = $newPassword }
    Assert-Status '/api/v1/auth/refresh' 401 @{ refreshToken = $login.refreshToken }
    try {
        Invoke-WebRequest "$baseUrl/api/v1/auth/me" -Headers @{ Authorization = "Bearer $($login.accessToken)" } -UseBasicParsing | Out-Null
        throw 'Old access token survived password reset'
    } catch {
        if (-not $_.Exception.Response -or [int]$_.Exception.Response.StatusCode -ne 401) { throw }
    }
    Assert-Status '/api/v1/auth/forgotPassword' 200 @{ email = $email }
    $expiredCode = Read-Code
    & sqlcmd -S $pipeName -d $database -E -b -Q "UPDATE [commerce].[EmailCodeChallenges] SET ExpiresAt=DATEADD(second,-1,SYSDATETIMEOFFSET()) WHERE Purpose='reset_password' AND ConsumedAt IS NULL" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Code expiry fixture failed' }
    Assert-Status '/api/v1/auth/resetPassword' 400 @{ email = $email; resetCode = $expiredCode; newPassword = $lastPassword }
    Start-Api
    Assert-Status '/api/v1/auth/forgotPassword' 200 @{ email = 'missing@example.test' }
    Assert-Status '/api/v1/auth/forgotPassword' 200 @{ email = $email }
    $limitedCode = Read-Code
    $wrongCode = if ($limitedCode[0] -eq '0') { '1' + $limitedCode.Substring(1) } else { '0' + $limitedCode.Substring(1) }
    for ($attempt = 0; $attempt -lt 5; $attempt++) {
        Assert-Status '/api/v1/auth/resetPassword' 400 @{ email = $email; resetCode = $wrongCode; newPassword = $lastPassword }
    }
    Assert-Status '/api/v1/auth/resetPassword' 400 @{ email = $email; resetCode = $limitedCode; newPassword = $lastPassword }
    Assert-Status '/api/v1/auth/forgotPassword' 200 @{ email = $email }
    $concurrentCode = Read-Code
    Start-Api
    $jobs = @(1, 2 | ForEach-Object {
        Start-Job -ScriptBlock {
            param($url, $body)
            try { [int](Invoke-WebRequest $url -Method Post -ContentType 'application/json' -Body $body -UseBasicParsing).StatusCode }
            catch { if (-not $_.Exception.Response) { throw }; [int]$_.Exception.Response.StatusCode }
        } -ArgumentList "$baseUrl/api/v1/auth/resetPassword", (@{ email = $email; resetCode = $concurrentCode; newPassword = $lastPassword } | ConvertTo-Json)
    })
    $jobs | Wait-Job | Out-Null
    $statuses = @($jobs | Receive-Job -ErrorAction Stop)
    $jobs | Remove-Job
    if (@($statuses | Where-Object { $_ -eq 200 }).Count -ne 1 -or @($statuses | Where-Object { $_ -eq 400 }).Count -ne 1) { throw 'Concurrent code redemption was not single use' }
    Assert-Status '/api/v1/auth/login' 200 @{ email = $email; password = $lastPassword }
    Start-Api
    Assert-Status '/api/v1/auth/forgotPassword' 200 @{ email = $email }
    $rollbackCode = Read-Code
    & sqlcmd -S $pipeName -d $database -E -b -Q "CREATE TRIGGER [commerce].[TR_CodeConsumeFailure] ON [commerce].[EmailCodeChallenges] AFTER UPDATE AS BEGIN THROW 51093, 'Code consumption failure test', 1; END" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'OTP rollback fixture failed' }
    Assert-Status '/api/v1/auth/resetPassword' 500 @{ email = $email; resetCode = $rollbackCode; newPassword = $newPassword }
    & sqlcmd -S $pipeName -d $database -E -b -Q "DROP TRIGGER [commerce].[TR_CodeConsumeFailure]" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'OTP rollback fixture cleanup failed' }
    Assert-Status '/api/v1/auth/login' 200 @{ email = $email; password = $lastPassword }
    Assert-Status '/api/v1/auth/resetPassword' 200 @{ email = $email; resetCode = $rollbackCode; newPassword = $newPassword }
    Start-Api
    $beforeLockLogin = Invoke-RestMethod "$baseUrl/api/v1/auth/login" -Method Post -ContentType 'application/json' -Body (@{ email = $email; password = $newPassword } | ConvertTo-Json)
    for ($attempt = 0; $attempt -lt 5; $attempt++) {
        Assert-Status '/api/v1/auth/login' 401 @{ email = $email; password = 'Wrong!Aa123456789' }
    }
    Assert-Status '/api/v1/auth/login' 401 @{ email = $email; password = $newPassword }
    Assert-Status '/api/v1/auth/refresh' 401 @{ refreshToken = $beforeLockLogin.refreshToken }
    Assert-Status '/api/v1/auth/refresh/' 401 @{ refreshToken = $beforeLockLogin.refreshToken }
    Start-Api
    Assert-Status '/api/v1/auth/forgotPassword' 200 @{ email = $email }
    $lockedCode = Read-Code
    Assert-Status '/api/v1/auth/resetPassword' 200 @{ email = $email; resetCode = $lockedCode; newPassword = $lastPassword }
    Assert-Status '/api/v1/auth/login' 401 @{ email = $email; password = $lastPassword }
    & sqlcmd -S $pipeName -d $database -E -b -Q "IF EXISTS (SELECT 1 FROM [commerce].[EmailCodeChallenges] WHERE LEN(CodeHash)<>64 OR ProtectedSecret='' OR ProtectedToken='') THROW 51090, 'OTP storage is incomplete', 1; IF NOT EXISTS (SELECT 1 FROM [commerce].[EmailCodeChallenges] WHERE Attempts=5) THROW 51091, 'OTP attempt limit was not persisted', 1" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'OTP storage/attempt audit failed' }
    'PASS: six-digit SMTP codes, resend, expiry, five-attempt limit, restart, single-use concurrency, password validation, token revocation and login lockout'
}
finally {
    if ($apiProcess -and -not $apiProcess.HasExited) { Stop-Process -Id $apiProcess.Id -Force }
    if ($smtpProcess -and -not $smtpProcess.HasExited) { Stop-Process -Id $smtpProcess.Id -Force }
    if ($database -match '^net108khai_codetest_[a-f0-9]{12}$') {
        $pipeName = (sqllocaldb info MSSQLLocalDB | Select-String 'Instance pipe name:' | ForEach-Object { $_.ToString().Split(':', 2)[1].Trim() })
        if ($pipeName) { & sqlcmd -S $pipeName -E -Q "IF DB_ID(N'$database') IS NOT NULL BEGIN ALTER DATABASE [$database] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [$database] END" | Out-Null }
    }
    Remove-Item -LiteralPath $stdout, $stderr, $smtpOut, $smtpErr -ErrorAction SilentlyContinue
}
