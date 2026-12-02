param(
    [int]$ApiPort = 8081,
    [int]$ConfiguredApiPort = 8082,
    [int]$SmtpFailureApiPort = 8083,
    [int]$StubPort = 17000
)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$project = Join-Path $root 'src/Net108Khai.Api'
$artifact = Join-Path $root '.artifacts/ai-smoke'
New-Item -ItemType Directory -Force $artifact | Out-Null
$processes = @()
$oldEndpoint = $env:Ai__Endpoint
$oldModel = $env:Ai__Model
$oldConnection = $env:ConnectionStrings__Commerce
$oldEnvironment = $env:ASPNETCORE_ENVIRONMENT
$oldSmtpPort = $env:Smtp__Port

function Wait-Ready([int]$Port) {
    for ($attempt = 0; $attempt -lt 40; $attempt++) {
        try {
            $result = Invoke-RestMethod "http://localhost:$Port/health/ready"
            if ($result.status -eq 'ready') { return }
        } catch { }
        Start-Sleep -Milliseconds 500
    }
    throw "API on port $Port did not become ready"
}

function Assert-Status([scriptblock]$Request, [int]$Expected) {
    try {
        & $Request | Out-Null
        throw "Expected HTTP $Expected but request succeeded"
    } catch {
        if ($_.Exception.Message -eq "Expected HTTP $Expected but request succeeded") { throw }
        $status = [int]$_.Exception.Response.StatusCode
        if ($status -ne $Expected) { throw "Expected HTTP $Expected, got $status" }
    }
}

function Latest-Code([string]$Recipient) {
    for ($attempt = 0; $attempt -lt 20; $attempt++) {
        try {
            $response = Invoke-WebRequest 'http://localhost:8025/api/v1/message/latest' -UseBasicParsing
            $mail = [Text.Encoding]::UTF8.GetString($response.RawContentStream.ToArray()) | ConvertFrom-Json
            if (@($mail.To | ForEach-Object { $_.Address }) -contains $Recipient -and
                $mail.HTML -match '<strong>([^<]+)</strong>') {
                return [System.Net.WebUtility]::HtmlDecode($Matches[1])
            }
        } catch { }
        Start-Sleep -Milliseconds 250
    }
    throw 'Confirmation code did not arrive in Mailpit'
}

try {
    $passwordLine = Get-Content (Join-Path $root '.env') | Where-Object { $_ -match '^MSSQL_SA_PASSWORD=' } | Select-Object -Last 1
    $dbPassword = $passwordLine -replace '^MSSQL_SA_PASSWORD=', ''
    if (-not $dbPassword) { throw 'Set MSSQL_SA_PASSWORD in .env first.' }
    $env:ConnectionStrings__Commerce = "Server=127.0.0.1,1433;Database=net108khai;User Id=sa;Password=$dbPassword;Encrypt=True;TrustServerCertificate=True"
    $env:ASPNETCORE_ENVIRONMENT = 'Development'
    $env:Ai__Endpoint = ''
    $env:Ai__Model = ''
    $plainApi = Start-Process dotnet -ArgumentList @('bin/Release/net10.0/Net108Khai.Api.dll', '--urls', "http://localhost:$ApiPort") -WorkingDirectory $project -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $artifact 'plain.out') -RedirectStandardError (Join-Path $artifact 'plain.err')
    $processes += $plainApi
    Wait-Ready $ApiPort
    try {
        Invoke-WebRequest -UseBasicParsing -Method Post "http://localhost:$ApiPort/api/v1/auth/register" -Headers @{ Authorization = 'Bearer SENTINEL_AUTH_HEADER' } -ContentType 'application/json' -Body '{"email":}' | Out-Null
        throw 'Malformed JSON was accepted'
    } catch {
        if ($_.Exception.Message -eq 'Malformed JSON was accepted') { throw }
        if ([int]$_.Exception.Response.StatusCode -ne 400) { throw 'Malformed JSON did not return HTTP 400' }
        $reader = New-Object IO.StreamReader($_.Exception.Response.GetResponseStream())
        $errorBody = $reader.ReadToEnd()
        if ($errorBody -match 'SENTINEL_AUTH_HEADER|Authorization|BadHttpRequestException|exception') {
            throw 'Error response exposed request headers or exception details'
        }
    }

    $email = "ai-smoke-$([guid]::NewGuid().ToString('N'))@example.test"
    $password = "Smoke!Aa1$([guid]::NewGuid().ToString('N'))"
    $identity = @{ email = $email; password = $password } | ConvertTo-Json
    Invoke-RestMethod -Method Post "http://localhost:$ApiPort/api/v1/auth/register" -ContentType 'application/json' -Body $identity | Out-Null
    $env:Smtp__Port = '19999'
    $badSmtpApi = Start-Process dotnet -ArgumentList @('bin/Release/net10.0/Net108Khai.Api.dll', '--urls', "http://localhost:$SmtpFailureApiPort") -WorkingDirectory $project -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $artifact 'smtp.out') -RedirectStandardError (Join-Path $artifact 'smtp.err')
    $processes += $badSmtpApi
    Wait-Ready $SmtpFailureApiPort
    Assert-Status { Invoke-RestMethod -Method Post "http://localhost:$SmtpFailureApiPort/api/v1/auth/resendConfirmationEmail" -ContentType 'application/json' -Body (@{ email = $email } | ConvertTo-Json) } 503
    $env:Smtp__Port = $oldSmtpPort
    $code = Latest-Code $email
    Invoke-RestMethod -Method Post "http://localhost:$ApiPort/api/v1/auth/confirm-email-code" -ContentType 'application/json' -Body (@{ email = $email; code = $code } | ConvertTo-Json) | Out-Null
    $login = Invoke-RestMethod -Method Post "http://localhost:$ApiPort/api/v1/auth/login" -ContentType 'application/json' -Body $identity
    $headers = @{ Authorization = "Bearer $($login.accessToken)" }
    $body = @{ message = 'recommend a book' } | ConvertTo-Json
    Assert-Status { Invoke-RestMethod -Method Post "http://localhost:$ApiPort/api/v1/assistant/recommend" -Headers $headers -ContentType 'application/json' -Body $body } 503

    $catalog = Invoke-RestMethod "http://localhost:$ApiPort/api/v1/products"
    $variant = @($catalog.items | ForEach-Object { $_.variants })[0]
    if (-not $variant) { throw 'No catalog variant available for AI smoke' }
    $stub = Start-Process python -ArgumentList @('scripts/ai-smoke-stub.py', $StubPort, $variant.id) -WorkingDirectory $root -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $artifact 'stub.out') -RedirectStandardError (Join-Path $artifact 'stub.err')
    $processes += $stub
    $env:Ai__Endpoint = "http://127.0.0.1:$StubPort/v1/chat/completions"
    $env:Ai__Model = 'smoke-stub'
    $configuredApi = Start-Process dotnet -ArgumentList @('bin/Release/net10.0/Net108Khai.Api.dll', '--urls', "http://localhost:$ConfiguredApiPort") -WorkingDirectory $project -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $artifact 'configured.out') -RedirectStandardError (Join-Path $artifact 'configured.err')
    $processes += $configuredApi
    Wait-Ready $ConfiguredApiPort

    $result = Invoke-RestMethod -Method Post "http://localhost:$ConfiguredApiPort/api/v1/assistant/recommend" -Headers $headers -ContentType 'application/json' -Body $body
    if (@($result.products).Count -ne 1 -or $result.products[0].variantId -ne $variant.id -or
        $result.products[0].priceVnd -ne $variant.priceVnd -or $result.products[0].stock -ne $variant.stock) {
        throw 'AI result did not use the catalog as the source of truth'
    }
    Assert-Status { Invoke-RestMethod -Method Post "http://localhost:$ConfiguredApiPort/api/v1/assistant/recommend" -Headers $headers -ContentType 'application/json' -Body (@{ message = 'malformed-provider' } | ConvertTo-Json) } 502
    Write-Output 'PASS: malformed JSON 400 without header/stack leak; SMTP failure 503; AI unavailable 503; configured provider 200 with catalog price/stock; invented SKU filtered; malformed provider 502'
} finally {
    foreach ($process in $processes) {
        if ($process -and -not $process.HasExited) { Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue }
    }
    $env:Ai__Endpoint = $oldEndpoint
    $env:Ai__Model = $oldModel
    $env:ConnectionStrings__Commerce = $oldConnection
    $env:ASPNETCORE_ENVIRONMENT = $oldEnvironment
    $env:Smtp__Port = $oldSmtpPort
}
