param([string]$Configuration = 'Release')
$ErrorActionPreference = 'Stop'
$project = Join-Path $PSScriptRoot '..\src\Net108Khai.Api'
$dll = Join-Path $project "bin\$Configuration\net10.0\Net108Khai.Api.dll"
$database = 'net108khai_aitrace_' + [guid]::NewGuid().ToString('N').Substring(0, 12)
$baseUrl = 'http://127.0.0.1:18100'
$email = "$database@example.test"
$password = 'Trace!Aa1' + [guid]::NewGuid().ToString('N')
$stdout = Join-Path $env:TEMP "$database.out"
$stderr = Join-Path $env:TEMP "$database.err"
$stubOut = Join-Path $env:TEMP "$database-stub.out"
$stubErr = Join-Path $env:TEMP "$database-stub.err"
$apiProcess = $null
$stubProcess = $null
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:ConnectionStrings__Commerce = "Server=(localdb)\MSSQLLocalDB;Database=$database;Trusted_Connection=True;TrustServerCertificate=True"
$env:Demo__SeedProducts = 'false'
$env:Bootstrap__AdminEmail = $email
$env:Bootstrap__AdminPassword = $password
$env:Ai__Endpoint = 'http://127.0.0.1:18101/v1/chat/completions'
$env:Ai__Model = 'smoke-stub'
$env:Ai__ApiKey = 'SENTINEL_AI_SECRET_DO_NOT_LOG'
$env:Ai__TimeoutSeconds = '1'

function Assert-Status([string]$url, [string]$method, [hashtable]$headers, [int]$expected, [string]$body = '') {
    try {
        $arguments = @{ Uri = $url; Method = $method; Headers = $headers; UseBasicParsing = $true }
        if ($body) { $arguments.Body = $body; $arguments.ContentType = 'application/json' }
        $status = [int](Invoke-WebRequest @arguments).StatusCode
    } catch {
        if (-not $_.Exception.Response) { throw }
        $status = [int]$_.Exception.Response.StatusCode
    }
    if ($status -ne $expected) { throw "Expected $expected, got ${status}: $method $url" }
}

try {
    & dotnet $dll --migrate | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Migration failed' }
    & dotnet $dll --bootstrap-admin | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Admin setup failed' }
    $pipeName = (sqllocaldb info MSSQLLocalDB | Select-String 'Instance pipe name:' | ForEach-Object { $_.ToString().Split(':', 2)[1].Trim() })
    $buyerEmail = "buyer-$email"
    $env:Bootstrap__AdminEmail = $buyerEmail
    & dotnet $dll --bootstrap-admin | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Buyer setup failed' }
    & sqlcmd -S $pipeName -d $database -E -b -Q "DELETE ur FROM [commerce].[AspNetUserRoles] ur JOIN [commerce].[AspNetUsers] u ON u.Id=ur.UserId WHERE u.Email=N'$buyerEmail'" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Buyer role setup failed' }
    $apiProcess = Start-Process dotnet -ArgumentList @($dll, '--urls', $baseUrl) -WorkingDirectory $project -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdout -RedirectStandardError $stderr
    $ready = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        try { $ready = (Invoke-RestMethod "$baseUrl/health/ready").status -eq 'ready'; if ($ready) { break } }
        catch { Start-Sleep -Milliseconds 500 }
    }
    if (-not $ready) { throw 'API did not become ready' }
    $login = Invoke-RestMethod "$baseUrl/api/v1/auth/login" -Method Post -ContentType 'application/json' -Body (@{ email = $email; password = $password } | ConvertTo-Json)
    $auth = @{ Authorization = "Bearer $($login.accessToken)" }
    $seller = Invoke-RestMethod "$baseUrl/api/v1/admin/wms/sellers" -Method Post -Headers $auth -ContentType 'application/json' -Body '{"name":"Trace seller"}'
    $product = Invoke-RestMethod "$baseUrl/api/v1/admin/products/" -Method Post -Headers $auth -ContentType 'application/json' -Body (@{ name = 'Trace product'; description = 'Selection source'; category = 'books'; sellerId = $seller.id; variants = @(@{ sku = "TRACE-$database"; name = 'Standard'; priceVnd = 1000; stock = 1 }) } | ConvertTo-Json -Depth 5)
    Assert-Status "$baseUrl/api/v1/admin/products/$($product.id)/publish" 'POST' $auth 204
    $variantId = (Invoke-RestMethod "$baseUrl/api/v1/products/$($product.id)").variants[0].id
    $stubProcess = Start-Process python -ArgumentList @('ai-smoke-stub.py', '18101', $variantId) -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput $stubOut -RedirectStandardError $stubErr
    for ($attempt = 0; $attempt -lt 20; $attempt++) {
        try { Invoke-RestMethod 'http://127.0.0.1:18101/state' | Out-Null; break }
        catch { Start-Sleep -Milliseconds 100 }
    }
    $result = Invoke-RestMethod "$baseUrl/api/v1/assistant/recommend" -Method Post -Headers $auth -ContentType 'application/json' -Body '{"message":"SENTINEL_CUSTOMER_CONTENT_DO_NOT_LOG"}'
    if (-not $result.invocationId -or $result.promptVersion -ne 'product-selection-v2') { throw 'AI response did not include invocation and prompt version' }
    $trace = Invoke-RestMethod "$baseUrl/api/v1/admin/ai/invocations/$($result.invocationId)" -Headers $auth
    if ($trace.model -ne 'smoke-stub' -or $trace.promptVersion -ne 'product-selection-v2' -or $trace.statusCode -ne 200 -or -not $trace.completedAt -or -not $trace.traceId -or $trace.durationMs -lt 0 -or $trace.usageStatus -ne 'reported' -or $trace.inputTokens -ne 10 -or $trace.outputTokens -ne 4 -or $trace.totalTokens -ne 14) { throw 'AI usage/trace metadata was not recorded' }
    foreach ($usageCase in @(@{ message = 'missing-usage-provider'; expected = 'not_reported' }, @{ message = 'invalid-usage-provider'; expected = 'invalid' })) {
        $response = Invoke-RestMethod "$baseUrl/api/v1/assistant/recommend" -Method Post -Headers $auth -ContentType 'application/json' -Body (@{ message = $usageCase.message } | ConvertTo-Json)
        $usage = Invoke-RestMethod "$baseUrl/api/v1/admin/ai/invocations/$($response.invocationId)" -Headers $auth
        if ($usage.usageStatus -ne $usageCase.expected -or $null -ne $usage.inputTokens -or $null -ne $usage.totalTokens) { throw 'Missing/invalid usage was treated as a known token count' }
    }
    Assert-Status "$baseUrl/api/v1/assistant/recommend" 'POST' $auth 504 '{"message":"timeout-provider"}'
    $failed = Invoke-RestMethod "$baseUrl/api/v1/admin/ai/invocations/?statusCode=504" -Headers $auth
    if ($failed.total -ne 1 -or $failed.items[0].errorCode -ne 'ai_timeout') { throw 'AI timeout was not traced' }
    $beforeRequests = (Invoke-RestMethod 'http://127.0.0.1:18101/state').requests
    & sqlcmd -S $pipeName -d $database -E -b -Q "CREATE TRIGGER [commerce].[TR_AiStartFailure] ON [commerce].[AiInvocations] AFTER INSERT AS BEGIN THROW 51095, 'AI trace start failure test', 1; END" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'AI start failure fixture failed' }
    Assert-Status "$baseUrl/api/v1/assistant/recommend" 'POST' $auth 503 '{"message":"Audit unavailable"}'
    if ((Invoke-RestMethod 'http://127.0.0.1:18101/state').requests -ne $beforeRequests) { throw 'Provider was called without an initial audit record' }
    & sqlcmd -S $pipeName -d $database -E -b -Q "DROP TRIGGER [commerce].[TR_AiStartFailure]; EXEC(N'CREATE TRIGGER [commerce].[TR_AiFinishFailure] ON [commerce].[AiInvocations] AFTER UPDATE AS BEGIN THROW 51096, ''AI trace finish failure test'', 1; END')" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'AI finish failure fixture failed' }
    Assert-Status "$baseUrl/api/v1/assistant/recommend" 'POST' $auth 200 '{"message":"Preserve unfinished invocation"}'
    & sqlcmd -S $pipeName -d $database -E -b -Q "DROP TRIGGER [commerce].[TR_AiFinishFailure]" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'AI finish failure fixture cleanup failed' }
    $incomplete = Invoke-RestMethod "$baseUrl/api/v1/admin/ai/invocations/?incompleteOnly=true" -Headers $auth
    if ($incomplete.total -ne 1 -or $null -ne $incomplete.items[0].statusCode -or $null -ne $incomplete.items[0].completedAt) { throw 'Failed audit completion was not left explicitly unknown' }
    Assert-Status "$baseUrl/api/v1/admin/ai/invocations/" 'GET' @{} 401
    $buyerLogin = Invoke-RestMethod "$baseUrl/api/v1/auth/login" -Method Post -ContentType 'application/json' -Body (@{ email = $buyerEmail; password = $password } | ConvertTo-Json)
    $buyerAuth = @{ Authorization = "Bearer $($buyerLogin.accessToken)" }
    Assert-Status "$baseUrl/api/v1/admin/ai/invocations/" 'GET' $buyerAuth 403
    Assert-Status "$baseUrl/api/v1/admin/ai/invocations/$($result.invocationId)" 'GET' $buyerAuth 403
    Assert-Status "$baseUrl/api/v1/admin/ai/invocations/?page=0" 'GET' $auth 400
    $all = Invoke-WebRequest "$baseUrl/api/v1/admin/ai/invocations/" -Headers $auth -UseBasicParsing
    if ($all.Content -match 'SENTINEL_AI_SECRET|SENTINEL_CUSTOMER_CONTENT') { throw 'AI metadata API exposed sensitive content' }
    $log = (Get-Content -LiteralPath $stdout, $stderr -Raw -ErrorAction SilentlyContinue) -join ''
    if ($log -match 'SENTINEL_AI_SECRET|SENTINEL_CUSTOMER_CONTENT') { throw 'AI logs exposed sensitive content' }
    'PASS: prompt/model version, invocation/trace IDs, reported/unknown token usage, timeout trace, audit failure handling and secret/content exclusion'
}
finally {
    if ($apiProcess -and -not $apiProcess.HasExited) { Stop-Process -Id $apiProcess.Id -Force }
    if ($stubProcess -and -not $stubProcess.HasExited) { Stop-Process -Id $stubProcess.Id -Force }
    if ($database -match '^net108khai_aitrace_[a-f0-9]{12}$') {
        $pipeName = (sqllocaldb info MSSQLLocalDB | Select-String 'Instance pipe name:' | ForEach-Object { $_.ToString().Split(':', 2)[1].Trim() })
        if ($pipeName) { & sqlcmd -S $pipeName -E -Q "IF DB_ID(N'$database') IS NOT NULL BEGIN ALTER DATABASE [$database] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [$database] END" | Out-Null }
    }
    Remove-Item -LiteralPath $stdout, $stderr, $stubOut, $stubErr -ErrorAction SilentlyContinue
}
