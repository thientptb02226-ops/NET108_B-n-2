param([string]$SqlFile = '')
$ErrorActionPreference = 'Stop'
$project = Join-Path $PSScriptRoot '..\src\Net108Khai.Api'
$dll = Join-Path $project 'bin\Release\net10.0\Net108Khai.Api.dll'
$suffix = [guid]::NewGuid().ToString('N').Substring(0, 12)
$database = "net108khai_sqltest_$suffix"
$clone = "net108khai_sqlcopy_$suffix"
$artifact = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\.artifacts\sqlscript_$suffix"))
$backupPath = Join-Path $artifact 'source.bak'
$dataPath = Join-Path $artifact 'copy.mdf'
$logPath = Join-Path $artifact 'copy_log.ldf'
$oldConnection = $env:ConnectionStrings__Commerce
$oldSeed = $env:Demo__SeedProducts
$oldEnvironment = $env:ASPNETCORE_ENVIRONMENT
$oldEmail = $env:Bootstrap__AdminEmail
$oldPassword = $env:Bootstrap__AdminPassword
& sqllocaldb start MSSQLLocalDB | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'SQL Server LocalDB could not start' }
$pipeName = (sqllocaldb info MSSQLLocalDB | Select-String 'Instance pipe name:' | ForEach-Object { $_.ToString().Split(':', 2)[1].Trim() })
if (-not $pipeName) { throw 'SQL Server LocalDB pipe not found' }
if (-not $SqlFile) {
    $SqlFile = (Get-ChildItem (Join-Path $PSScriptRoot 'sql') -Filter 'commerce-through-*.sql' -File | Sort-Object Name | Select-Object -Last 1).FullName
}
if (-not $SqlFile -or -not (Test-Path -LiteralPath $SqlFile)) { throw 'Export the Commerce SQL script first' }
$SqlFile = [IO.Path]::GetFullPath($SqlFile)
$latest = [IO.Path]::GetFileNameWithoutExtension($SqlFile).Replace('commerce-through-', '')
if ($latest -notmatch '^\d{14}_[A-Za-z0-9]+$') { throw 'SQL artifact filename must identify a migration' }

function Sql([string]$dbName, [string]$query) {
    & sqlcmd -S $pipeName -d $dbName -E -C -b -Q $query | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "SQL verification failed in $dbName" }
}
function Apply-Script([string]$dbName) {
    $output = & sqlcmd -S $pipeName -d $dbName -E -C -b -x -i $SqlFile
    if ($LASTEXITCODE -ne 0) {
        $output | Select-Object -Last 20 | Write-Output
        throw "Versioned SQL script failed in $dbName"
    }
}
function Read-State([string]$dbName) {
    $connection = New-Object System.Data.SqlClient.SqlConnection("Server=$pipeName;Database=$dbName;Integrated Security=True;TrustServerCertificate=True")
    try {
        $connection.Open()
        $command = $connection.CreateCommand()
        $command.CommandText = @'
SELECT
 (SELECT Id,Email,EmailConfirmed FROM commerce.AspNetUsers ORDER BY Id FOR JSON PATH) AS users,
 (SELECT Id,Name,SellerId,IsPublished FROM commerce.Products ORDER BY Id FOR JSON PATH) AS products,
 (SELECT Id,ProductId,SellerId,Sku,PriceVnd,Stock FROM commerce.ProductVariants ORDER BY Id FOR JSON PATH) AS variants,
 (SELECT WarehouseId,VariantId,Quantity FROM commerce.WarehouseStocks ORDER BY WarehouseId,VariantId FOR JSON PATH) AS balances,
 (SELECT Id,VariantId,Delta,Reason FROM commerce.InventoryMovements ORDER BY Id FOR JSON PATH) AS ledger,
 (SELECT Id,WarehouseId,VariantId,Delta,Reason FROM commerce.WarehouseMovements ORDER BY Id FOR JSON PATH) AS warehouseLedger,
 (SELECT Id,Title,Content,Version,Status FROM commerce.KnowledgeDocuments ORDER BY Id FOR JSON PATH) AS knowledge
FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
'@
        return [string]$command.ExecuteScalar()
    } finally { $connection.Dispose() }
}

try {
    New-Item -ItemType Directory -Path $artifact -Force | Out-Null
    Sql 'master' "CREATE DATABASE [$database]"
    Apply-Script $database
    $env:ConnectionStrings__Commerce = "Server=(localdb)\MSSQLLocalDB;Database=$database;Trusted_Connection=True;TrustServerCertificate=True"
    $env:ASPNETCORE_ENVIRONMENT = 'Development'
    $env:Demo__SeedProducts = 'true'
    & dotnet $dll --migrate | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Sample data setup failed' }
    $env:Bootstrap__AdminEmail = "$database@example.test"
    $env:Bootstrap__AdminPassword = 'SqlTest!Aa1' + [guid]::NewGuid().ToString('N')
    & dotnet $dll --bootstrap-admin | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Identity setup failed' }
    Sql $database "IF (SELECT COUNT(*) FROM commerce.ProductVariants)<>50 THROW 51100, 'Expected 50 seed SKUs', 1; IF NOT EXISTS(SELECT 1 FROM __EFMigrationsHistory WHERE MigrationId=N'$latest') THROW 51101, 'Target migration missing', 1"
    $before = Read-State $database
    Apply-Script $database
    if ((Read-State $database) -cne $before) { throw 'Running SQL script twice changed data' }

    # The newer tables are empty here; exercise guarded rollback only on this private fixture.
    & dotnet ef database update 20261130134209_KnowledgeDocuments --project $project --configuration Release --no-build | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Fixture rollback to previous schema failed' }
    if ((Read-State $database) -cne $before) { throw 'Rollback changed existing catalog/identity/stock' }
    $legacyId = [guid]::NewGuid()
    Sql $database "INSERT INTO commerce.KnowledgeDocuments (Id,Title,Content,SourceUrl,Locale,Audience,Status,Version,EffectiveFrom,UpdatedAt) VALUES ('$legacyId',N'Legacy policy',N'Existing text before upgrade',N'https://example.test/policy',N'vi-VN',N'public',N'draft',3,SYSDATETIMEOFFSET(),SYSDATETIMEOFFSET())"
    $sourceState = Read-State $database
    $backupLiteral = $backupPath.Replace("'", "''")
    Sql 'master' "BACKUP DATABASE [$database] TO DISK=N'$backupLiteral' WITH COPY_ONLY,INIT,CHECKSUM; RESTORE VERIFYONLY FROM DISK=N'$backupLiteral' WITH CHECKSUM"

    $connection = New-Object System.Data.SqlClient.SqlConnection("Server=$pipeName;Database=master;Integrated Security=True;TrustServerCertificate=True")
    try {
        $connection.Open()
        $command = $connection.CreateCommand()
        $command.CommandText = "SELECT name,type FROM sys.master_files WHERE database_id=DB_ID(N'$database') ORDER BY type"
        $table = New-Object System.Data.DataTable
        $table.Load($command.ExecuteReader())
        $dataLogical = ($table.Rows | Where-Object type -eq 0).name.Replace("'", "''")
        $logLogical = ($table.Rows | Where-Object type -eq 1).name.Replace("'", "''")
    } finally { $connection.Dispose() }
    $dataLiteral = $dataPath.Replace("'", "''")
    $logLiteral = $logPath.Replace("'", "''")
    Sql 'master' "RESTORE DATABASE [$clone] FROM DISK=N'$backupLiteral' WITH MOVE N'$dataLogical' TO N'$dataLiteral', MOVE N'$logLogical' TO N'$logLiteral', CHECKSUM"
    Apply-Script $clone
    if ((Read-State $clone) -cne $sourceState) { throw 'Upgrade on restored copy changed existing data' }
    Sql $clone "IF NOT EXISTS(SELECT 1 FROM __EFMigrationsHistory WHERE MigrationId=N'$latest') THROW 51102, 'Copy did not upgrade', 1; IF (SELECT COUNT(*) FROM commerce.KnowledgeRevisions WHERE DocumentId='$legacyId' AND Version=3 AND Action='baseline')<>1 THROW 51103, 'Legacy revision was not preserved', 1; IF EXISTS(SELECT 1 FROM commerce.ProductVariants v WHERE v.Stock <> COALESCE((SELECT SUM(s.Quantity) FROM commerce.WarehouseStocks s WHERE s.VariantId=v.Id),0)) THROW 51104, 'Stock mismatch after upgrade', 1"
    Apply-Script $clone
    if ((Read-State $clone) -cne $sourceState -or (Read-State $database) -cne $sourceState) { throw 'Replay changed copy data or touched source' }
    Sql $clone "IF (SELECT COUNT(*) FROM commerce.KnowledgeRevisions WHERE DocumentId='$legacyId')<>1 THROW 51105, 'Replay duplicated legacy history', 1"
    'PASS: versioned T-SQL on empty SQL Server, replay with 50 SKUs/identity/stock, guarded rollback, backup/restore to isolated copy and forward upgrade without data changes'
}
finally {
    $env:ConnectionStrings__Commerce = $oldConnection
    $env:Demo__SeedProducts = $oldSeed
    $env:ASPNETCORE_ENVIRONMENT = $oldEnvironment
    $env:Bootstrap__AdminEmail = $oldEmail
    $env:Bootstrap__AdminPassword = $oldPassword
    foreach ($dbName in @($clone, $database)) {
        if ($dbName -match '^net108khai_sql(test|copy)_[a-f0-9]{12}$') {
            Sql 'master' "IF DB_ID(N'$dbName') IS NOT NULL BEGIN ALTER DATABASE [$dbName] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [$dbName] END"
        }
    }
    $workspace = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
    if ($artifact.StartsWith($workspace + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase) -and (Split-Path $artifact -Leaf) -match '^sqlscript_[a-f0-9]{12}$') {
        foreach ($path in @($backupPath, $dataPath, $logPath)) { Remove-Item -LiteralPath $path -Force -ErrorAction SilentlyContinue }
        if ((Test-Path -LiteralPath $artifact) -and @(Get-ChildItem -LiteralPath $artifact -Force).Count -eq 0) { Remove-Item -LiteralPath $artifact -Force }
    }
}
