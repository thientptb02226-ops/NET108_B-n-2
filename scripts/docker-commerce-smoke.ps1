$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$suffix = [guid]::NewGuid().ToString('N').Substring(0, 12)
$projectName = "net108khai_sqlverify_$suffix"
$password = 'Verify!Aa1' + [guid]::NewGuid().ToString('N')
$baseUrl = 'http://127.0.0.1:18088'
$mailpit = 'http://127.0.0.1:18025'
$composeArgs = @('compose', '--project-directory', $root, '-p', $projectName, '-f', (Join-Path $root 'compose.yaml'), '-f', (Join-Path $PSScriptRoot 'compose-verification.yaml'))
$oldPassword = $env:MSSQL_SA_PASSWORD
$oldTag = $env:COMMERCE_VERIFY_TAG
$env:MSSQL_SA_PASSWORD = $password
$env:COMMERCE_VERIFY_TAG = $suffix
$resourcesAttempted = $false

function Compose([string[]]$arguments) {
    & docker @composeArgs @arguments
    if ($LASTEXITCODE -ne 0) { throw 'Private Compose command failed' }
}
function Read-Code([string]$recipient) {
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        $response = Invoke-WebRequest "$mailpit/api/v1/message/latest" -UseBasicParsing
        $message = [Text.Encoding]::UTF8.GetString($response.RawContentStream.ToArray()) | ConvertFrom-Json
        if (@($message.To | ForEach-Object Address) -contains $recipient -and $message.HTML -match '<strong>([0-9]{6})</strong>') { return $Matches[1] }
        Start-Sleep -Milliseconds 200
    }
    throw 'Mailpit did not receive the numeric verification code'
}

try {
    & docker info --format '{{.ServerVersion}}' | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Docker Engine is not running' }
    $occupied = @(Get-NetTCPConnection -LocalPort 15433,18088,18025,11025 -State Listen -ErrorAction SilentlyContinue)
    if ($occupied.Count -gt 0) { throw 'Private verification ports are already in use' }
    Compose -arguments @('config', '--quiet')
    $resourcesAttempted = $true
    Compose -arguments @('up', '--build', '-d')
    $ready = $false
    for ($attempt = 0; $attempt -lt 60; $attempt++) {
        try { $ready = (Invoke-RestMethod "$baseUrl/health/ready").status -eq 'ready'; if ($ready) { break } }
        catch { Start-Sleep -Milliseconds 500 }
    }
    if (-not $ready) { throw 'Compose API did not become ready' }
    $schema = Invoke-RestMethod "$baseUrl/openapi/v1.json"
    if (-not $schema.paths) { throw 'Compose OpenAPI schema is missing' }
    $latestMigration = (Get-ChildItem (Join-Path $PSScriptRoot '../src/Net108Khai.Api/Data/Migrations') -File |
        Where-Object { $_.Name -match '^\d{14}_[A-Za-z0-9]+\.cs$' } | Sort-Object Name | Select-Object -Last 1).BaseName
    if (-not $latestMigration) { throw 'Latest migration could not be determined' }
    Compose -arguments @('exec', '-T', '-e', "SQLCMDPASSWORD=$password", 'db', '/opt/mssql-tools18/bin/sqlcmd', '-S', 'localhost', '-U', 'sa', '-C', '-b', '-d', 'net108khai', '-Q', "IF NOT EXISTS(SELECT 1 FROM __EFMigrationsHistory WHERE MigrationId='$latestMigration') THROW 51110, 'Latest migration not applied', 1")
    $email = "docker-$suffix@example.test"
    $userPassword = 'Docker!Aa1' + [guid]::NewGuid().ToString('N')
    Invoke-RestMethod "$baseUrl/api/v1/auth/register" -Method Post -ContentType 'application/json' -Body (@{ email = $email; password = $userPassword } | ConvertTo-Json) | Out-Null
    $code = Read-Code $email
    Invoke-RestMethod "$baseUrl/api/v1/auth/confirm-email-code" -Method Post -ContentType 'application/json' -Body (@{ email = $email; code = $code } | ConvertTo-Json) | Out-Null
    $login = Invoke-RestMethod "$baseUrl/api/v1/auth/login" -Method Post -ContentType 'application/json' -Body (@{ email = $email; password = $userPassword } | ConvertTo-Json)
    $auth = @{ Authorization = "Bearer $($login.accessToken)" }
    if (-not (Invoke-RestMethod "$baseUrl/api/v1/auth/me" -Headers $auth).emailConfirmed) { throw 'Compose confirmed account is not authenticated' }
    # Restart checks both persisted Identity state and the shared Data Protection volume.
    Compose -arguments @('restart', 'api')
    $ready = $false
    for ($attempt = 0; $attempt -lt 60; $attempt++) {
        try { $ready = (Invoke-RestMethod "$baseUrl/health/ready").status -eq 'ready'; if ($ready) { break } }
        catch { Start-Sleep -Milliseconds 500 }
    }
    if (-not $ready) { throw 'Compose API did not restart' }
    if ((Invoke-RestMethod "$baseUrl/api/v1/auth/me" -Headers $auth).email -ne $email) { throw 'Account/token did not survive container restart' }
    Invoke-RestMethod "$baseUrl/api/v1/auth/refresh" -Method Post -ContentType 'application/json' -Body (@{ refreshToken = $login.refreshToken } | ConvertTo-Json) | Out-Null
    Invoke-RestMethod "$baseUrl/api/v1/auth/forgotPassword" -Method Post -ContentType 'application/json' -Body (@{ email = $email } | ConvertTo-Json) | Out-Null
    $resetCode = Read-Code $email
    $newPassword = 'Changed!Aa1' + [guid]::NewGuid().ToString('N')
    Invoke-RestMethod "$baseUrl/api/v1/auth/resetPassword" -Method Post -ContentType 'application/json' -Body (@{ email = $email; resetCode = $resetCode; newPassword = $newPassword } | ConvertTo-Json) | Out-Null
    Invoke-RestMethod "$baseUrl/api/v1/auth/login" -Method Post -ContentType 'application/json' -Body (@{ email = $email; password = $newPassword } | ConvertTo-Json) | Out-Null
    'PASS: isolated Compose SQL Server/migrator/API/Mailpit, latest migration, health/OpenAPI, six-digit email/reset and persisted identity/token across container restart'
}
finally {
    try {
        if ($resourcesAttempted -and $projectName -match '^net108khai_sqlverify_[a-f0-9]{12}$') {
            # Only the unique project created by this invocation owns these test volumes.
            & docker @composeArgs down --volumes --remove-orphans
            & docker image rm "net108khai-api:$suffix" | Out-Null
        }
    }
    finally {
        $env:MSSQL_SA_PASSWORD = $oldPassword
        $env:COMMERCE_VERIFY_TAG = $oldTag
    }
}
