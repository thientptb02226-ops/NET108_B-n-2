$ErrorActionPreference = 'Stop'
$project = Join-Path $PSScriptRoot '..\src\Net108Khai.Api'
$workspace = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$suffix = [guid]::NewGuid().ToString('N').Substring(0, 12)
$database = "net108khai_keytest_$suffix"
$artifact = Join-Path $workspace ".artifacts\keytest_$suffix"
$keyPath = Join-Path $artifact 'keys'
$certificatePath = Join-Path $artifact 'test.pfx'
$stdoutPath = Join-Path $artifact 'api-out.log'
$stderrPath = Join-Path $artifact 'api-err.log'
$baseUrl = 'http://127.0.0.1:18093'
$password = 'KeyTest!Aa1' + [guid]::NewGuid().ToString('N')
$certificatePassword = [guid]::NewGuid().ToString('N')
$email = "$database@example.test"
$apiProcess = $null
$rsa = $null
$certificate = $null

function Wait-Ready {
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        try {
            if ((Invoke-RestMethod "$baseUrl/health/ready").status -eq 'ready') { return }
        } catch { Start-Sleep -Milliseconds 500 }
    }
    throw 'Production API did not become ready'
}

try {
    New-Item -ItemType Directory -Path $keyPath -Force | Out-Null
    $rsa = [System.Security.Cryptography.RSA]::Create(2048)
    $request = [System.Security.Cryptography.X509Certificates.CertificateRequest]::new(
        'CN=Net108Khai Key Test', $rsa,
        [System.Security.Cryptography.HashAlgorithmName]::SHA256,
        [System.Security.Cryptography.RSASignaturePadding]::Pkcs1)
    $certificate = $request.CreateSelfSigned([datetimeoffset]::UtcNow.AddMinutes(-1), [datetimeoffset]::UtcNow.AddDays(1))
    [System.IO.File]::WriteAllBytes($certificatePath,
        $certificate.Export([System.Security.Cryptography.X509Certificates.X509ContentType]::Pfx, $certificatePassword))

    $env:ASPNETCORE_ENVIRONMENT = 'Production'
    $env:ConnectionStrings__Commerce = "Server=(localdb)\MSSQLLocalDB;Database=$database;Trusted_Connection=True;TrustServerCertificate=True"
    $env:DataProtection__KeyPath = $keyPath
    $env:DataProtection__CertificatePath = $certificatePath
    $env:DataProtection__CertificatePassword = $certificatePassword
    $env:Smtp__Host = '127.0.0.1'
    $env:Smtp__From = 'no-reply@example.test'
    $env:Smtp__User = 'test'
    $env:Smtp__Password = 'test'
    $env:Bootstrap__AdminEmail = $email
    $env:Bootstrap__AdminPassword = $password
    $env:Demo__SeedProducts = 'false'

    & dotnet run --project $project -c Release --no-build --no-launch-profile -- --migrate | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Migration failed' }
    & dotnet run --project $project -c Release --no-build --no-launch-profile -- --bootstrap-admin | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Admin setup failed' }
    $dll = Join-Path $project 'bin\Release\net10.0\Net108Khai.Api.dll'
    $apiProcess = Start-Process -FilePath dotnet -ArgumentList @($dll, '--urls', $baseUrl) -WorkingDirectory $project -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath
    Wait-Ready
    $login = Invoke-RestMethod -Method Post "$baseUrl/api/v1/auth/login" -ContentType 'application/json' -Body (@{ email = $email; password = $password } | ConvertTo-Json)
    if ($login.expiresIn -ne 900) { throw 'Access token lifetime is not 15 minutes' }
    $keys = @(Get-ChildItem -LiteralPath $keyPath -Filter 'key-*.xml' -File)
    if ($keys.Count -lt 1) { throw 'Data Protection key was not persisted' }
    foreach ($key in $keys) {
        $xml = Get-Content -LiteralPath $key.FullName -Raw
        if ($xml -notmatch '<encryptedSecret') { throw 'Data Protection key is not encrypted' }
    }
    Stop-Process -Id $apiProcess.Id -Force
    Wait-Process -Id $apiProcess.Id -ErrorAction SilentlyContinue
    $apiProcess = Start-Process -FilePath dotnet -ArgumentList @($dll, '--urls', $baseUrl) -WorkingDirectory $project -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath
    Wait-Ready
    $headers = @{ Authorization = "Bearer $($login.accessToken)" }
    if ((Invoke-WebRequest "$baseUrl/api/v1/auth/me" -Headers $headers -UseBasicParsing).StatusCode -ne 200) { throw 'Access token failed after restart' }
    $refresh = Invoke-RestMethod -Method Post "$baseUrl/api/v1/auth/refresh" -ContentType 'application/json' -Body (@{ refreshToken = $login.refreshToken } | ConvertTo-Json)
    if (-not $refresh.accessToken) { throw 'Refresh token failed after restart' }
    'PASS: Production Data Protection key encrypted and persisted; access/refresh tokens survive API restart'
}
finally {
    if ($apiProcess -and -not $apiProcess.HasExited) { Stop-Process -Id $apiProcess.Id -Force }
    if ($certificate) { $certificate.Dispose() }
    if ($rsa) { $rsa.Dispose() }
    if ($database -match '^net108khai_keytest_[a-f0-9]{12}$') {
        $pipeName = (sqllocaldb info MSSQLLocalDB | Select-String 'Instance pipe name:' | ForEach-Object { $_.ToString().Split(':', 2)[1].Trim() })
        if ($pipeName) { & sqlcmd -S $pipeName -E -Q "IF DB_ID(N'$database') IS NOT NULL BEGIN ALTER DATABASE [$database] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [$database] END" | Out-Null }
    }
    $resolvedArtifact = [System.IO.Path]::GetFullPath($artifact)
    if ($resolvedArtifact.StartsWith($workspace + [System.IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase) -and
        (Split-Path $resolvedArtifact -Leaf) -match '^keytest_[a-f0-9]{12}$' -and
        (Test-Path -LiteralPath $resolvedArtifact)) {
        Remove-Item -LiteralPath $resolvedArtifact -Recurse -Force
    }
}
