$ErrorActionPreference='Stop'
$project=Join-Path $PSScriptRoot '../src/Net108Khai.Api'
$database='net108khai_wmstest_'+[guid]::NewGuid().ToString('N').Substring(0,12)
$baseUrl='http://127.0.0.1:18106'
$email="$database@example.test"
$password='Demo!Aa1'+[guid]::NewGuid().ToString('N')
$stdoutPath=Join-Path $env:TEMP "$database-demo-commerce.out"
$stderrPath=Join-Path $env:TEMP "$database-demo-commerce.err"
$apiProcess=$null
$pipeName=$null
$environmentNames=@('ASPNETCORE_ENVIRONMENT','Demo__SeedProducts','ConnectionStrings__Commerce','Bootstrap__AdminEmail','Bootstrap__AdminPassword')
$previousEnvironment=@{}
foreach ($name in $environmentNames) {$previousEnvironment[$name]=[Environment]::GetEnvironmentVariable($name,'Process')}
function Assert-Status([string]$url,[string]$method,[hashtable]$headers,[int]$expected) {
    try {$status=[int](Invoke-WebRequest $url -Method $method -Headers $headers -UseBasicParsing).StatusCode}
    catch {if (-not $_.Exception.Response) {throw};$status=[int]$_.Exception.Response.StatusCode}
    if ($status -ne $expected) {throw "Expected $expected, got $status for $method $url"}
}
function Action-Sql([string]$query) {
    $sqlOutput=& sqlcmd -S $pipeName -d $database -E -b -Q $query
    if ($LASTEXITCODE -ne 0) {throw "Demo fixture SQL failed: $($sqlOutput -join ' ')"}
}
try {
    if (@(Get-NetTCPConnection -LocalPort 18106 -State Listen -ErrorAction SilentlyContinue).Count -gt 0) {throw 'Demo verification port is in use'}
    $env:ASPNETCORE_ENVIRONMENT='Development'
    $env:Demo__SeedProducts='false'
    $env:ConnectionStrings__Commerce="Server=(localdb)\MSSQLLocalDB;Database=$database;Trusted_Connection=True;TrustServerCertificate=True"
    & sqllocaldb start MSSQLLocalDB|Out-Null
    if ($LASTEXITCODE -ne 0) {throw 'SQL Server LocalDB could not start'}
    & dotnet run --project $project -c Release --no-build --no-launch-profile -- --migrate|Out-Null
    if ($LASTEXITCODE -ne 0) {throw 'Demo migration failed'}
    $pipeName=(sqllocaldb info MSSQLLocalDB|Select-String 'Instance pipe name:'|ForEach-Object {$_.ToString().Split(':',2)[1].Trim()})
    if (-not $pipeName) {throw 'SQL Server LocalDB pipe not found'}
    foreach ($account in @($email,"buyer-$email","support-$email")) {
        $env:Bootstrap__AdminEmail=$account
        $env:Bootstrap__AdminPassword=$password
        & dotnet run --project $project -c Release --no-build --no-launch-profile -- --bootstrap-admin|Out-Null
        if ($LASTEXITCODE -ne 0) {throw 'Demo account fixture failed'}
    }
    Action-Sql "DELETE ur FROM commerce.AspNetUserRoles ur JOIN commerce.AspNetUsers u ON u.Id=ur.UserId WHERE u.Email IN (N'buyer-$email',N'support-$email'); INSERT commerce.AspNetUserRoles(UserId,RoleId) SELECT u.Id,r.Id FROM commerce.AspNetUsers u CROSS JOIN commerce.AspNetRoles r WHERE u.Email=N'support-$email' AND r.Name='SupportAgent'"
    $dll=Join-Path $project 'bin/Release/net10.0/Net108Khai.Api.dll'
    $apiProcess=Start-Process -FilePath dotnet -ArgumentList @($dll,'--urls',$baseUrl) -WorkingDirectory $project -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath
    $ready=$false
    for ($attempt=0;$attempt -lt 30;$attempt++) {try {$ready=(Invoke-RestMethod "$baseUrl/health/ready").status -eq 'ready';if ($ready) {break}} catch {Start-Sleep -Milliseconds 500}}
    if (-not $ready) {throw 'Demo API did not become ready'}
    $login=Invoke-RestMethod "$baseUrl/api/v1/auth/login" -Method Post -ContentType 'application/json' -Body (@{email=$email;password=$password}|ConvertTo-Json)
    $auth=@{Authorization="Bearer $($login.accessToken)"}
    $login=Invoke-RestMethod "$baseUrl/api/v1/auth/login" -Method Post -ContentType 'application/json' -Body (@{email="buyer-$email";password=$password}|ConvertTo-Json)
    $supportAuth=@{Authorization="Bearer $($login.accessToken)"}
    $login=Invoke-RestMethod "$baseUrl/api/v1/auth/login" -Method Post -ContentType 'application/json' -Body (@{email="support-$email";password=$password}|ConvertTo-Json)
    $demoStaffAuth=@{Authorization="Bearer $($login.accessToken)"}
    . (Join-Path $PSScriptRoot 'demo-commerce-cases.ps1')
} finally {
    if ($apiProcess -and -not $apiProcess.HasExited) {Stop-Process -Id $apiProcess.Id -Force}
    if ($pipeName -and $database -match '^net108khai_wmstest_[a-f0-9]{12}$') {
        & sqlcmd -S $pipeName -E -b -Q "IF DB_ID(N'$database') IS NOT NULL BEGIN ALTER DATABASE [$database] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [$database] END"|Out-Null
        if ($LASTEXITCODE -ne 0) {Write-Warning 'Could not remove the private demo-commerce test database'}
    }
    foreach ($name in $environmentNames) {[Environment]::SetEnvironmentVariable($name,$previousEnvironment[$name],'Process')}
    Remove-Item -LiteralPath $stdoutPath,$stderrPath -ErrorAction SilentlyContinue
}
