$ErrorActionPreference = 'Stop'
$project = Join-Path $PSScriptRoot '..\src\Net108Khai.Api'
$migrationFolder = Join-Path $project 'Data\Migrations'
$latest = Get-ChildItem -LiteralPath $migrationFolder -File | Where-Object { $_.Name -match '^\d{14}_.+\.cs$' -and $_.Name -notlike '*.Designer.cs' } | Sort-Object Name | Select-Object -Last 1
if (-not $latest) { throw 'No versioned Commerce migrations found' }
$target = $latest.BaseName
$outputFolder = Join-Path $PSScriptRoot 'sql'
$outputFile = Join-Path $outputFolder "commerce-through-$target.sql"
$oldConnection = $env:ConnectionStrings__Commerce
try {
    # Script generation needs a provider connection string but does not connect to this database.
    if (-not $env:ConnectionStrings__Commerce) {
        $env:ConnectionStrings__Commerce = 'Server=(localdb)\MSSQLLocalDB;Database=net108khai_script_design;Trusted_Connection=True;TrustServerCertificate=True'
    }
    & dotnet build $project -c Release --no-restore | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Release build failed' }
    & dotnet ef migrations has-pending-model-changes --project $project --configuration Release --no-build | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Create the missing migration before exporting SQL' }
    New-Item -ItemType Directory -Path $outputFolder -Force | Out-Null
    & dotnet ef migrations script 0 $target --idempotent --project $project --configuration Release --no-build --output $outputFile | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'SQL export failed' }
    "Exported versioned SQL: $outputFile"
}
finally { $env:ConnectionStrings__Commerce = $oldConnection }
