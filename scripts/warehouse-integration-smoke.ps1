$ErrorActionPreference = 'Stop'
$project = Join-Path $PSScriptRoot '..\src\Net108Khai.Api'
$database = 'net108khai_wmstest_' + [guid]::NewGuid().ToString('N').Substring(0, 12)
$baseUrl = 'http://127.0.0.1:18091'
$password = 'Wms!Aa1' + [guid]::NewGuid().ToString('N')
$email = "$database@example.test"
$staffEmail = "staff-$database@example.test"
$catalogEmail = "catalog-$database@example.test"
$supportEmail = "support-$database@example.test"
$stdoutPath = Join-Path $env:TEMP "$database-out.log"
$stderrPath = Join-Path $env:TEMP "$database-err.log"
$apiProcess = $null
$aiProcess = $null
$stubProcess = $null
$oldAiEndpoint = $env:Ai__Endpoint
$oldAiModel = $env:Ai__Model
$oldAiTimeout = $env:Ai__TimeoutSeconds
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:ConnectionStrings__Commerce = "Server=(localdb)\MSSQLLocalDB;Database=$database;Trusted_Connection=True;TrustServerCertificate=True"
$env:Demo__SeedProducts = 'false'

function Assert-Status([string]$url, [string]$method, [hashtable]$headers, [int]$expected, [string]$body = '') {
    try {
        $options = @{ Uri = $url; Method = $method; Headers = $headers; UseBasicParsing = $true }
        if ($body) { $options.Body = $body; $options.ContentType = 'application/json' }
        $response = Invoke-WebRequest @options
        $actual = [int]$response.StatusCode
    } catch {
        if (-not $_.Exception.Response) { throw }
        $actual = [int]$_.Exception.Response.StatusCode
    }
    if ($actual -ne $expected) { throw "Expected $expected, got ${actual}: $method $url" }
}

try {
    & dotnet ef database update 20261201112056_ProductVariantAttributes --project $project --configuration Release --no-build | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Pre-history migration failed' }
    $pipeName = (sqllocaldb info MSSQLLocalDB | Select-String 'Instance pipe name:' | ForEach-Object { $_.ToString().Split(':', 2)[1].Trim() })
    $baselineKnowledgeId = [guid]::NewGuid().ToString()
    & sqlcmd -S $pipeName -d $database -E -b -Q "INSERT INTO [commerce].[KnowledgeDocuments] (Id,Title,Content,SourceUrl,Locale,Audience,Status,Version,EffectiveFrom,UpdatedAt) VALUES ('$baselineKnowledgeId',N'Legacy document',N'Existing content before history migration',N'https://example.test/legacy',N'vi-VN',N'public',N'draft',7,SYSDATETIMEOFFSET(),SYSDATETIMEOFFSET())" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Legacy knowledge fixture failed' }
    & dotnet run --project $project -c Release --no-build --no-launch-profile -- --migrate | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Migration failed' }
    & sqlcmd -S $pipeName -d $database -E -b -Q "IF (SELECT COUNT(*) FROM [commerce].[KnowledgeRevisions] WHERE DocumentId='$baselineKnowledgeId' AND Action='baseline' AND Version=7 AND ActorUserId IS NULL AND JSON_VALUE(SnapshotJson,'$.content')=N'Existing content before history migration') <> 1 THROW 51070, 'Knowledge baseline migration failed', 1" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Knowledge baseline backfill failed' }
    & dotnet ef database update 20261201112056_ProductVariantAttributes --project $project --configuration Release --no-build | Out-Null
    if ($LASTEXITCODE -eq 0) { throw 'Rollback deleted populated knowledge history' }
    & sqlcmd -S $pipeName -d $database -E -b -Q "IF NOT EXISTS (SELECT 1 FROM [commerce].[KnowledgeRevisions] WHERE DocumentId='$baselineKnowledgeId') THROW 51072, 'Rollback damaged history', 1" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Rollback guard did not preserve history' }
    & dotnet run --project $project -c Release --no-build --no-launch-profile -- --migrate | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Restore latest schema after rollback probe failed' }
    $env:Bootstrap__AdminEmail = $email
    $env:Bootstrap__AdminPassword = $password
    & dotnet run --project $project -c Release --no-build --no-launch-profile -- --bootstrap-admin | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Admin setup failed' }
    foreach ($newEmail in @($staffEmail, $catalogEmail, $supportEmail)) {
        $env:Bootstrap__AdminEmail = $newEmail
        & dotnet run --project $project -c Release --no-build --no-launch-profile -- --bootstrap-admin | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "Test account setup failed: $newEmail" }
    }
    $pipeName = (sqllocaldb info MSSQLLocalDB | Select-String 'Instance pipe name:' | ForEach-Object { $_.ToString().Split(':', 2)[1].Trim() })
    $staffRoleSql = "DELETE ur FROM [commerce].[AspNetUserRoles] ur JOIN [commerce].[AspNetUsers] u ON u.Id=ur.UserId JOIN [commerce].[AspNetRoles] r ON r.Id=ur.RoleId WHERE u.Email IN (N'$staffEmail',N'$catalogEmail',N'$supportEmail') AND r.Name=N'Admin'"
    & sqlcmd -S $pipeName -d $database -E -b -Q $staffRoleSql | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Staff role setup failed' }
    foreach ($grant in @(@{ email = $staffEmail; role = 'InventoryManager' }, @{ email = $catalogEmail; role = 'CatalogManager' }, @{ email = $supportEmail; role = 'SupportAgent' })) {
        $env:Bootstrap__GrantEmail = $grant.email
        $env:Bootstrap__GrantRole = $grant.role
        & dotnet run --project $project -c Release --no-build --no-launch-profile -- --grant-role | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "CLI role grant failed: $($grant.role)" }
    }
    $dll = Join-Path $project 'bin\Release\net10.0\Net108Khai.Api.dll'
    $apiProcess = Start-Process -FilePath dotnet -ArgumentList @($dll, '--urls', $baseUrl) -WorkingDirectory $project -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath
    $ready = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        try { $ready = (Invoke-RestMethod "$baseUrl/health/ready").status -eq 'ready'; if ($ready) { break } }
        catch { Start-Sleep -Milliseconds 500 }
    }
    if (-not $ready) { throw 'API did not become ready' }
    $login = Invoke-RestMethod -Method Post "$baseUrl/api/v1/auth/login" -ContentType 'application/json' -Body (@{ email = $email; password = $password } | ConvertTo-Json)
    $auth = @{ Authorization = "Bearer $($login.accessToken)" }
    $staffLogin = Invoke-RestMethod -Method Post "$baseUrl/api/v1/auth/login" -ContentType 'application/json' -Body (@{ email = $staffEmail; password = $password } | ConvertTo-Json)
    $staffAuth = @{ Authorization = "Bearer $($staffLogin.accessToken)" }
    $catalogLogin = Invoke-RestMethod -Method Post "$baseUrl/api/v1/auth/login" -ContentType 'application/json' -Body (@{ email = $catalogEmail; password = $password } | ConvertTo-Json)
    $catalogRoleAuth = @{ Authorization = "Bearer $($catalogLogin.accessToken)" }
    $supportLogin = Invoke-RestMethod -Method Post "$baseUrl/api/v1/auth/login" -ContentType 'application/json' -Body (@{ email = $supportEmail; password = $password } | ConvertTo-Json)
    $supportAuth = @{ Authorization = "Bearer $($supportLogin.accessToken)" }
    $staffAccount = (Invoke-RestMethod "$baseUrl/api/v1/admin/staff/?q=$staffEmail" -Headers $auth).items[0]
    if ($staffAccount.roles -contains 'Admin' -or $staffAccount.roles -notcontains 'InventoryManager') { throw 'Staff role isolation failed' }
    foreach ($roleCheck in @(@{ email = $catalogEmail; role = 'CatalogManager' }, @{ email = $supportEmail; role = 'SupportAgent' })) {
        $account = (Invoke-RestMethod "$baseUrl/api/v1/admin/staff/?q=$($roleCheck.email)" -Headers $auth).items[0]
        if ($account.roles -contains 'Admin' -or $account.roles -notcontains $roleCheck.role) { throw "Role isolation failed: $($roleCheck.role)" }
    }
    Assert-Status "$baseUrl/api/v1/admin/products/" 'GET' @{} 401
    Assert-Status "$baseUrl/api/v1/admin/products/" 'GET' $catalogRoleAuth 200
    Assert-Status "$baseUrl/api/v1/admin/products/" 'GET' $supportAuth 403
    Assert-Status "$baseUrl/api/v1/admin/wms/warehouses" 'GET' $catalogRoleAuth 403
    Assert-Status "$baseUrl/api/v1/admin/wms/warehouses" 'GET' $supportAuth 403
    Assert-Status "$baseUrl/api/v1/admin/knowledge/" 'GET' $supportAuth 200
    Assert-Status "$baseUrl/api/v1/admin/knowledge/" 'GET' $catalogRoleAuth 403
    $missingKnowledgeId = [guid]::NewGuid().ToString()
    Assert-Status "$baseUrl/api/v1/admin/knowledge/$missingKnowledgeId/approve" 'POST' $supportAuth 403
    Assert-Status "$baseUrl/api/v1/admin/knowledge/$missingKnowledgeId/approve" 'POST' $auth 404
    Assert-Status "$baseUrl/api/v1/admin/returns/" 'GET' $supportAuth 200
    Assert-Status "$baseUrl/api/v1/admin/returns/" 'GET' $catalogRoleAuth 403
    Assert-Status "$baseUrl/api/v1/admin/staff/" 'GET' $supportAuth 403
    $applicationBody = @{ sellerType = 'individual'; shopName = 'Student Books'; contactPhone = '0901234567' } | ConvertTo-Json
    Assert-Status "$baseUrl/api/v1/seller-applications/" 'POST' @{} 401 $applicationBody
    Assert-Status "$baseUrl/api/v1/seller-applications/" 'POST' $staffAuth 400 '{"sellerType":"individual","shopName":"x","contactPhone":"bad"}'
    $firstApplication = Invoke-RestMethod -Method Post "$baseUrl/api/v1/seller-applications/" -Headers $staffAuth -ContentType 'application/json' -Body $applicationBody
    Assert-Status "$baseUrl/api/v1/seller-applications/" 'POST' $staffAuth 409 $applicationBody
    Assert-Status "$baseUrl/api/v1/admin/seller-applications/" 'GET' $staffAuth 403
    if (@((Invoke-RestMethod "$baseUrl/api/v1/seller-applications/me" -Headers $auth).items).Count -ne 0) { throw 'Seller application owner isolation failed' }
    $pendingApplications = (Invoke-RestMethod "$baseUrl/api/v1/admin/seller-applications/?status=pending" -Headers $auth).items
    if (@($pendingApplications).Count -ne 1 -or $pendingApplications[0].id -ne $firstApplication.id) { throw 'Admin seller application queue failed' }
    Assert-Status "$baseUrl/api/v1/admin/seller-applications/$($firstApplication.id)/decision" 'POST' $auth 400 '{"status":"rejected"}'
    Assert-Status "$baseUrl/api/v1/admin/seller-applications/$($firstApplication.id)/decision" 'POST' $staffAuth 403 '{"status":"rejected","note":"Incomplete"}'
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/seller-applications/$($firstApplication.id)/decision" -Headers $auth -ContentType 'application/json' -Body '{"status":"rejected","note":"Incomplete"}' | Out-Null
    $secondApplication = Invoke-RestMethod -Method Post "$baseUrl/api/v1/seller-applications/" -Headers $staffAuth -ContentType 'application/json' -Body (@{ sellerType = 'business'; shopName = 'Student Books'; contactPhone = '+84901234567' } | ConvertTo-Json)
    $approval = Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/seller-applications/$($secondApplication.id)/decision" -Headers $auth -ContentType 'application/json' -Body '{"status":"approved"}'
    if (-not $approval.sellerId -or -not $approval.defaultWarehouseId) { throw 'Seller approval did not create seller and warehouse' }
    $sellerAudit = (Invoke-RestMethod "$baseUrl/api/v1/admin/staff/audit" -Headers $auth).items
    if (@($sellerAudit | Where-Object { $_.action -eq 'seller_approved' -and $_.detail -eq $secondApplication.id }).Count -ne 1 -or @($sellerAudit | Where-Object { $_.action -eq 'seller_rejected' -and $_.detail -eq $firstApplication.id }).Count -ne 1) { throw 'Seller decision audit failed' }
    Assert-Status "$baseUrl/api/v1/admin/seller-applications/$($secondApplication.id)/decision" 'POST' $auth 409 '{"status":"approved"}'
    $memberships = @(Invoke-RestMethod "$baseUrl/api/v1/seller-memberships/me" -Headers $staffAuth)
    if ($memberships.Count -ne 1 -or $memberships[0].sellerId -ne $approval.sellerId -or $memberships[0].role -ne 'SellerOwner' -or $memberships[0].warehouses[0].id -ne $approval.defaultWarehouseId) { throw 'Approved seller membership/warehouse failed' }
    if ((Invoke-WebRequest "$baseUrl/api/v1/seller-memberships/me" -Headers $auth -UseBasicParsing).Content -ne '[]') { throw 'Seller membership owner isolation failed' }
    Assert-Status "$baseUrl/api/v1/admin/wms/sellers" 'GET' @{} 401
    $overview = Invoke-RestMethod "$baseUrl/api/v1/admin/overview" -Headers $auth
    if ($null -eq $overview.monthlyFlow -or $overview.monthlyFlow.Count -ne 6) { throw 'Overview flow query failed' }

    $seller = Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/wms/sellers" -Headers $auth -ContentType 'application/json' -Body '{"name":"Smoke Seller"}'
    $missingProductId = [guid]::NewGuid().ToString()
    $productUpdate = '{"name":"Test Product","description":"Role check","category":"books"}'
    Assert-Status "$baseUrl/api/v1/admin/products/$missingProductId" 'PUT' $catalogRoleAuth 404 $productUpdate
    Assert-Status "$baseUrl/api/v1/admin/products/$missingProductId" 'PUT' $supportAuth 403 $productUpdate
    Assert-Status "$baseUrl/api/v1/admin/products/$missingProductId" 'PUT' $staffAuth 403 $productUpdate
    $supplierBody = @{ sellerId = $seller.id; code = 'BOOKS'; name = 'Books Supplier'; phone = '0901234567'; email = 'supply@example.test' } | ConvertTo-Json
    $supplier = Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/wms/suppliers" -Headers $auth -ContentType 'application/json' -Body $supplierBody
    Assert-Status "$baseUrl/api/v1/admin/wms/suppliers" 'POST' $auth 409 $supplierBody
    $supplierList = (Invoke-RestMethod "$baseUrl/api/v1/admin/wms/suppliers?sellerId=$($seller.id)" -Headers $auth).items
    if (@($supplierList).Count -ne 1 -or $supplierList[0].id -ne $supplier.id) { throw 'Supplier query failed' }
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/admin/wms/suppliers/$($supplier.id)" -Headers $auth -ContentType 'application/json' -Body (@{ sellerId = $seller.id; code = 'BOOKS'; name = 'Books Supplier'; phone = '0901234567'; email = 'supply@example.test'; isActive = $false } | ConvertTo-Json) | Out-Null
    $warehouses = (Invoke-RestMethod "$baseUrl/api/v1/admin/wms/warehouses" -Headers $auth).items
    $source = $warehouses | Where-Object { $_.id -eq $seller.defaultWarehouseId }
    if (-not $source -or -not $source.isDefault) { throw 'Seller default warehouse missing' }
    $target = Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/wms/warehouses" -Headers $auth -ContentType 'application/json' -Body (@{ sellerId = $seller.id; code = "WMS-$database"; name = 'Second warehouse' } | ConvertTo-Json)
    if (@((Invoke-RestMethod "$baseUrl/api/v1/admin/wms/warehouses" -Headers $staffAuth).items).Count -ne 0) { throw 'Ungrant staff saw warehouses' }
    Assert-Status "$baseUrl/api/v1/admin/wms/warehouses/$($source.id)/stock" 'GET' $staffAuth 404
    Assert-Status "$baseUrl/api/v1/admin/wms/grants" 'POST' $staffAuth 403 (@{ userId = $staffAccount.id; warehouseId = $source.id } | ConvertTo-Json)
    $product = Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/products" -Headers $auth -ContentType 'application/json' -Body (@{
        name = 'Warehouse smoke product'; description = 'Integration check'; category = 'stationery'; sellerId = $seller.id
        variants = @(@{ sku = "WMS-$database"; name = 'Standard'; priceVnd = 12000; stock = 8 })
    } | ConvertTo-Json -Depth 5)
    $productDetail = Invoke-RestMethod "$baseUrl/api/v1/admin/products/$($product.id)" -Headers $auth
    $variantId = $productDetail.variants[0].id
    Assert-Status "$baseUrl/api/v1/admin/products" 'POST' $staffAuth 403 (@{ name = 'Denied'; description = 'Inventory role'; category = 'stationery'; variants = @(@{ sku = "DENIED-$database"; name = 'Standard'; priceVnd = 1000; stock = 0 }) } | ConvertTo-Json -Depth 5)
    Assert-Status "$baseUrl/api/v1/admin/products" 'POST' $auth 409 (@{ name = 'Duplicate'; description = 'Same SKU'; category = 'stationery'; sellerId = $seller.id; variants = @(@{ sku = "WMS-$database"; name = 'Standard'; priceVnd = 12000; stock = 0 }) } | ConvertTo-Json -Depth 5)
    $otherSeller = Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/wms/sellers" -Headers $auth -ContentType 'application/json' -Body '{"name":"Other Smoke Seller"}'
    $sameSkuOtherSeller = Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/products" -Headers $auth -ContentType 'application/json' -Body (@{ name = 'Other seller product'; description = 'Same seller-visible SKU'; category = 'stationery'; sellerId = $otherSeller.id; variants = @(@{ sku = "WMS-$database"; name = 'Standard'; priceVnd = 13000; stock = 2 }) } | ConvertTo-Json -Depth 5)
    if (-not $sameSkuOtherSeller.id -or $sameSkuOtherSeller.id -eq $product.id) { throw 'Seller-scoped SKU failed' }
    $sellerProducts = Invoke-RestMethod "$baseUrl/api/v1/admin/products/?sellerId=$($otherSeller.id)&q=WMS-$database" -Headers $auth
    if ($sellerProducts.total -ne 1 -or $sellerProducts.items[0].id -ne $sameSkuOtherSeller.id -or $sellerProducts.items[0].sellerId -ne $otherSeller.id) { throw 'Admin seller filter failed' }
    $draftProducts = Invoke-RestMethod "$baseUrl/api/v1/admin/products/?published=false&q=WMS-$database" -Headers $auth
    if (-not @($draftProducts.items | Where-Object id -eq $product.id).Count) { throw 'Admin draft query omitted product' }
    if (@((Invoke-RestMethod "$baseUrl/api/v1/products?q=WMS-$database").items).Count -ne 0) { throw 'Draft product leaked into public catalog' }
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/admin/products/$($product.id)" -Headers $auth -ContentType 'application/json' -Body '{"name":"Warehouse smoke product updated","description":"Updated through admin API","category":"stationery"}' | Out-Null
    if ((Invoke-RestMethod "$baseUrl/api/v1/admin/products/$($product.id)" -Headers $auth).name -ne 'Warehouse smoke product updated') { throw 'Admin product update failed' }
    Assert-Status "$baseUrl/api/v1/admin/variants/$variantId/stock-adjustments" 'POST' $staffAuth 403 (@{ delta = 1; reason = 'denied'; warehouseId = $source.id } | ConvertTo-Json)
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/wms/grants" -Headers $auth -ContentType 'application/json' -Body (@{ userId = $staffAccount.id; warehouseId = $source.id } | ConvertTo-Json) | Out-Null
    if (@((Invoke-RestMethod "$baseUrl/api/v1/admin/wms/warehouses" -Headers $staffAuth).items).Count -ne 1) { throw 'Staff warehouse scope failed' }
    Assert-Status "$baseUrl/api/v1/admin/wms/transfers" 'POST' $staffAuth 403 (@{ variantId = $variantId; fromWarehouseId = $source.id; toWarehouseId = $target.id; quantity = 1; reason = 'denied target' } | ConvertTo-Json)
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/wms/grants" -Headers $auth -ContentType 'application/json' -Body (@{ userId = $staffAccount.id; warehouseId = $target.id } | ConvertTo-Json) | Out-Null
    $sourceStock = (Invoke-RestMethod "$baseUrl/api/v1/admin/wms/warehouses/$($source.id)/stock" -Headers $auth).items
    if (($sourceStock | Where-Object variantId -eq $variantId).quantity -ne 8) { throw 'Initial stock not in default warehouse' }

    Assert-Status "$baseUrl/api/v1/admin/wms/transfers" 'POST' $auth 409 (@{ variantId = $variantId; fromWarehouseId = $source.id; toWarehouseId = $target.id; quantity = 9; reason = 'overdraw' } | ConvertTo-Json)
    $transferId = [guid]::NewGuid().ToString()
    $transferUrl = "$baseUrl/api/v1/admin/wms/transfers/$transferId"
    $transferBody = @{ variantId = $variantId; fromWarehouseId = $source.id; toWarehouseId = $target.id; quantity = 3; reason = 'smoke' } | ConvertTo-Json
    Assert-Status $transferUrl 'PUT' @{} 401 $transferBody
    Assert-Status $transferUrl 'PUT' $supportAuth 403 $transferBody
    Assert-Status "$baseUrl/api/v1/admin/wms/transfers/$([guid]::Empty)" 'PUT' $auth 400 $transferBody
    & sqlcmd -S $pipeName -d $database -E -b -Q "CREATE TRIGGER [commerce].[TR_TransferFailure] ON [commerce].[WarehouseMovements] AFTER INSERT AS BEGIN THROW 51090, 'Transfer failure test', 1; END" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Transfer failure fixture failed' }
    Assert-Status $transferUrl 'PUT' $auth 500 $transferBody
    & sqlcmd -S $pipeName -d $database -E -b -Q "DROP TRIGGER [commerce].[TR_TransferFailure]; IF EXISTS(SELECT 1 FROM [commerce].[WarehouseTransfers] WHERE Id='$transferId') OR EXISTS(SELECT 1 FROM [commerce].[WarehouseMovements] WHERE WarehouseTransferId='$transferId') OR (SELECT Quantity FROM [commerce].[WarehouseStocks] WHERE WarehouseId='$($source.id)' AND VariantId='$variantId')<>8 THROW 51092, 'Transfer failure did not roll back', 1" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Transfer transaction rollback failed' }
    $transferJobs = 1..2 | ForEach-Object {
        Start-Job -ScriptBlock {
            param($url,$headers,$body)
            try { [int](Invoke-WebRequest $url -Method Put -Headers $headers -ContentType 'application/json' -Body $body -UseBasicParsing).StatusCode }
            catch { if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode } else { throw } }
        } -ArgumentList $transferUrl,$auth,$transferBody
    }
    $transferResults = @($transferJobs | Wait-Job | Receive-Job)
    $transferJobs | Remove-Job
    if (@($transferResults | Where-Object { $_ -eq 200 }).Count -ne 2) { throw 'Concurrent transfer retry failed' }
    Assert-Status $transferUrl 'PUT' $auth 200 $transferBody
    Assert-Status $transferUrl 'PUT' $auth 409 ($transferBody.Replace('smoke','changed payload'))
    Assert-Status $transferUrl 'PUT' $staffAuth 404 $transferBody
    $transferView = Invoke-RestMethod $transferUrl -Headers $auth
    if ($transferView.id -ne $transferId -or $transferView.quantity -ne 3 -or $transferView.globalStock -ne 8) { throw 'Transfer snapshot was not persisted' }
    & sqlcmd -S $pipeName -d $database -E -b -Q "IF (SELECT COUNT(*) FROM [commerce].[WarehouseMovements] WHERE WarehouseTransferId='$transferId')<>2 OR (SELECT SUM(Delta) FROM [commerce].[WarehouseMovements] WHERE WarehouseTransferId='$transferId')<>0 OR (SELECT COUNT(*) FROM [commerce].[AdminAuditEvents] WHERE Action='warehouse_transfer' AND Detail='$transferId')<>1 THROW 51093, 'Transfer replay duplicated ledger or audit', 1" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Transfer ledger/audit deduplication failed' }
    & dotnet ef database update 20261202020634_AiInvocations --project $project --configuration Release --no-build | Out-Null
    if ($LASTEXITCODE -eq 0) { throw 'Rollback removed populated transfer history' }
    Assert-Status $transferUrl 'GET' $auth 200
    $adjusted = Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/variants/$variantId/stock-adjustments" -Headers $auth -ContentType 'application/json' -Body (@{ delta = -2; reason = 'smoke outbound'; warehouseId = $target.id } | ConvertTo-Json)
    if ($adjusted.stock -ne 6) { throw 'Global stock after adjustment was wrong' }
    $replayedTransfer = Invoke-RestMethod -Method Put $transferUrl -Headers $auth -ContentType 'application/json' -Body $transferBody
    if ($replayedTransfer.globalStock -ne 8 -or $replayedTransfer.createdAt -ne $transferView.createdAt) { throw 'Transfer replay returned current values instead of original snapshot' }
    $sourceStock = (Invoke-RestMethod "$baseUrl/api/v1/admin/wms/warehouses/$($source.id)/stock" -Headers $auth).items
    $targetStock = (Invoke-RestMethod "$baseUrl/api/v1/admin/wms/warehouses/$($target.id)/stock" -Headers $auth).items
    if (($sourceStock | Where-Object variantId -eq $variantId).quantity -ne 5 -or ($targetStock | Where-Object variantId -eq $variantId).quantity -ne 1) { throw 'Per-warehouse balances were wrong' }
    $movement = (Invoke-RestMethod "$baseUrl/api/v1/admin/wms/warehouses/$($target.id)/movements" -Headers $auth).items
    if (@($movement).Count -ne 2) { throw 'Warehouse movement ledger was wrong' }
    Assert-Status "$baseUrl/api/v1/admin/variants/$variantId/stock-adjustments" 'POST' $staffAuth 200 (@{ delta = 1; reason = 'staff inbound'; warehouseId = $source.id } | ConvertTo-Json)
    Invoke-RestMethod -Method Delete "$baseUrl/api/v1/admin/wms/grants/$($source.id)/$($staffAccount.id)" -Headers $auth | Out-Null
    Assert-Status $transferUrl 'GET' $staffAuth 404
    Assert-Status $transferUrl 'PUT' $staffAuth 403 $transferBody
    Assert-Status "$baseUrl/api/v1/admin/wms/warehouses/$($source.id)/stock" 'GET' $staffAuth 404
    Assert-Status "$baseUrl/api/v1/admin/variants/$variantId/stock-adjustments" 'POST' $staffAuth 403 (@{ delta = 1; reason = 'revoked'; warehouseId = $source.id } | ConvertTo-Json)
    Assert-Status "$baseUrl/api/v1/admin/inventory/reconciliation" 'GET' @{} 401
    Assert-Status "$baseUrl/api/v1/admin/inventory/reconciliation" 'GET' $staffAuth 403
    Assert-Status "$baseUrl/api/v1/admin/inventory/reconciliation?page=0" 'GET' $auth 400
    $reconciled = Invoke-RestMethod "$baseUrl/api/v1/admin/inventory/reconciliation?sellerId=$($seller.id)" -Headers $auth
    $reconciledVariant = $reconciled.items | Where-Object variantId -eq $variantId
    if (-not $reconciledVariant.matches -or $reconciledVariant.stock -ne 7 -or @($reconciledVariant.warehouses).Count -ne 2) { throw 'Inventory reconciliation did not match valid balances' }
    & sqlcmd -S $pipeName -d $database -E -b -Q "UPDATE [commerce].[WarehouseStocks] SET Quantity=Quantity+1 WHERE WarehouseId='$($target.id)' AND VariantId='$variantId'" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Inventory discrepancy fixture failed' }
    $discrepancies = Invoke-RestMethod "$baseUrl/api/v1/admin/inventory/reconciliation?sellerId=$($seller.id)&mismatchesOnly=true" -Headers $auth
    if ($discrepancies.total -ne 1 -or $discrepancies.items[0].variantId -ne $variantId -or $discrepancies.items[0].matches -or $discrepancies.items[0].warehouseQuantity -ne 8) { throw 'Inventory report did not detect incorrect balance' }
    & sqlcmd -S $pipeName -d $database -E -b -Q "DELETE FROM [commerce].[WarehouseStocks] WHERE WarehouseId='$($target.id)' AND VariantId='$variantId'" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Missing balance fixture failed' }
    $missingBalance = (Invoke-RestMethod "$baseUrl/api/v1/admin/inventory/reconciliation?mismatchesOnly=true" -Headers $auth).items | Where-Object variantId -eq $variantId
    $missingWarehouse = $missingBalance.warehouses | Where-Object warehouseId -eq $target.id
    if (-not $missingWarehouse -or $missingWarehouse.quantity -ne 0 -or $missingWarehouse.ledgerQuantity -ne 1 -or $missingWarehouse.matches) { throw 'Inventory report missed a ledger without balance' }
    & sqlcmd -S $pipeName -d $database -E -b -Q "INSERT INTO [commerce].[WarehouseStocks] (WarehouseId,VariantId,Quantity) VALUES ('$($target.id)','$variantId',1)" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Balance fixture restore failed' }
    if ((Invoke-RestMethod "$baseUrl/api/v1/admin/inventory/reconciliation?mismatchesOnly=true" -Headers $auth).total -ne 0) { throw 'Restored inventory still reported discrepancies' }
    $documentProduct = Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/products/" -Headers $auth -ContentType 'application/json' -Body (@{ name = 'Document stock'; description = 'Receipt issue test'; category = 'stationery'; sellerId = $seller.id; variants = @(@{ sku = "DOC-A-$database"; name = 'A'; priceVnd = 1000; stock = 0 }, @{ sku = "DOC-B-$database"; name = 'B'; priceVnd = 1000; stock = 0 }) } | ConvertTo-Json -Depth 5)
    $documentVariants = (Invoke-RestMethod "$baseUrl/api/v1/admin/products/$($documentProduct.id)" -Headers $auth).variants
    $receiptId = [guid]::NewGuid().ToString()
    $receiptBody = @{ warehouseId = $target.id; type = 'receipt'; reason = 'Supplier delivery'; lines = @(@{ variantId = $documentVariants[0].id; quantity = 3 }, @{ variantId = $documentVariants[1].id; quantity = 2 }) } | ConvertTo-Json -Depth 5
    Assert-Status "$baseUrl/api/v1/admin/wms/stock-documents/$receiptId" 'PUT' @{} 401 $receiptBody
    Assert-Status "$baseUrl/api/v1/admin/wms/stock-documents/$receiptId" 'PUT' $supportAuth 403 $receiptBody
    $receipt = Invoke-RestMethod -Method Put "$baseUrl/api/v1/admin/wms/stock-documents/$receiptId" -Headers $staffAuth -ContentType 'application/json' -Body $receiptBody
    if ($receipt.status -ne 'draft' -or @($receipt.lines).Count -ne 2) { throw 'Receipt draft was invalid' }
    Assert-Status "$baseUrl/api/v1/admin/wms/stock-documents/$receiptId" 'PUT' $staffAuth 200 $receiptBody
    Assert-Status "$baseUrl/api/v1/admin/wms/stock-documents/$receiptId" 'PUT' $staffAuth 409 ($receiptBody.Replace('Supplier delivery','Different reason'))
    Assert-Status "$baseUrl/api/v1/admin/wms/stock-documents/$receiptId/post" 'POST' $staffAuth 403
    if ((Invoke-RestMethod "$baseUrl/api/v1/admin/products/$($documentProduct.id)" -Headers $auth).variants[0].stock -ne 0) { throw 'Draft receipt changed inventory' }
    & sqlcmd -S $pipeName -d $database -E -b -Q "CREATE TRIGGER [commerce].[TR_StockDocumentFailure] ON [commerce].[WarehouseMovements] AFTER INSERT AS BEGIN THROW 51081, 'Stock document failure test', 1; END" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Stock document failure fixture failed' }
    Assert-Status "$baseUrl/api/v1/admin/wms/stock-documents/$receiptId/post" 'POST' $auth 500
    & sqlcmd -S $pipeName -d $database -E -b -Q "DROP TRIGGER [commerce].[TR_StockDocumentFailure]; IF EXISTS (SELECT 1 FROM [commerce].[InventoryMovements] WHERE StockDocumentId='$receiptId') OR EXISTS (SELECT 1 FROM [commerce].[StockDocuments] WHERE Id='$receiptId' AND Status<>'draft') THROW 51082, 'Failed document posting was not rolled back', 1" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Stock document failure did not roll back ledger/status' }
    $postedReceipt = Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/wms/stock-documents/$receiptId/post" -Headers $auth
    if ($postedReceipt.status -ne 'posted' -or -not $postedReceipt.postedByUserId -or -not $postedReceipt.postedAt) { throw 'Receipt approval missing' }
    Assert-Status "$baseUrl/api/v1/admin/wms/stock-documents/$receiptId/post" 'POST' $auth 200
    Assert-Status "$baseUrl/api/v1/admin/wms/stock-documents/$receiptId/cancel" 'POST' $auth 409
    $receivedStock = (Invoke-RestMethod "$baseUrl/api/v1/admin/products/$($documentProduct.id)" -Headers $auth).variants
    if ($receivedStock[0].stock -ne 3 -or $receivedStock[1].stock -ne 2) { throw 'Receipt stock was duplicated or wrong' }
    $excessId = [guid]::NewGuid().ToString()
    $excessBody = @{ warehouseId = $target.id; type = 'issue'; reason = 'Excess request'; lines = @(@{ variantId = $documentVariants[0].id; quantity = 1 }, @{ variantId = $documentVariants[1].id; quantity = 3 }) } | ConvertTo-Json -Depth 5
    Assert-Status "$baseUrl/api/v1/admin/wms/stock-documents/$excessId" 'PUT' $staffAuth 201 $excessBody
    Assert-Status "$baseUrl/api/v1/admin/wms/stock-documents/$excessId/post" 'POST' $auth 409
    $afterExcess = (Invoke-RestMethod "$baseUrl/api/v1/admin/products/$($documentProduct.id)" -Headers $auth).variants
    if ($afterExcess[0].stock -ne 3 -or $afterExcess[1].stock -ne 2) { throw 'Rejected multi-line issue partially changed stock' }
    Assert-Status "$baseUrl/api/v1/admin/wms/stock-documents/$excessId/cancel" 'POST' $staffAuth 204
    Assert-Status "$baseUrl/api/v1/admin/wms/stock-documents/$excessId/post" 'POST' $auth 409
    $issueId = [guid]::NewGuid().ToString()
    $issueBody = @{ warehouseId = $target.id; type = 'issue'; reason = 'Dispatch supplies'; lines = @(@{ variantId = $documentVariants[0].id; quantity = 2 }, @{ variantId = $documentVariants[1].id; quantity = 1 }) } | ConvertTo-Json -Depth 5
    Assert-Status "$baseUrl/api/v1/admin/wms/stock-documents/$issueId" 'PUT' $staffAuth 201 $issueBody
    $issueJobs = @(1, 2 | ForEach-Object {
        Start-Job -ScriptBlock {
            param($url, $headers)
            Invoke-RestMethod -Method Post $url -Headers $headers
        } -ArgumentList "$baseUrl/api/v1/admin/wms/stock-documents/$issueId/post", $auth
    })
    $issueJobs | Wait-Job | Out-Null
    $issueResults = @($issueJobs | Receive-Job -ErrorAction Stop)
    $issueJobs | Remove-Job
    if ($issueResults.Count -ne 2 -or @($issueResults | Where-Object status -eq 'posted').Count -ne 2) { throw 'Concurrent issue posting failed' }
    $issuedStock = (Invoke-RestMethod "$baseUrl/api/v1/admin/products/$($documentProduct.id)" -Headers $auth).variants
    if ($issuedStock[0].stock -ne 1 -or $issuedStock[1].stock -ne 1) { throw 'Posted issue stock was duplicated or wrong' }
    $documentMovement = (Invoke-RestMethod "$baseUrl/api/v1/admin/inventory/$($documentVariants[0].id)/movements" -Headers $auth).items
    if (@($documentMovement | Where-Object stockDocumentId -eq $receiptId).Count -ne 1 -or @($documentMovement | Where-Object stockDocumentId -eq $issueId).Count -ne 1) { throw 'Document reference missing from movement API' }
    & sqlcmd -S $pipeName -d $database -E -b -Q "IF (SELECT COUNT(*) FROM [commerce].[InventoryMovements] WHERE StockDocumentId='$receiptId')<>2 OR (SELECT COUNT(*) FROM [commerce].[WarehouseMovements] WHERE StockDocumentId='$issueId')<>2 OR EXISTS(SELECT 1 FROM [commerce].[InventoryMovements] WHERE StockDocumentId='$excessId') THROW 51080, 'Document ledger invalid', 1" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Stock document ledger audit failed' }
    Invoke-RestMethod -Method Delete "$baseUrl/api/v1/admin/wms/grants/$($target.id)/$($staffAccount.id)" -Headers $auth | Out-Null
    Assert-Status "$baseUrl/api/v1/admin/wms/stock-documents/$receiptId" 'GET' $staffAuth 404
    if ((Invoke-RestMethod "$baseUrl/api/v1/admin/wms/stock-documents/?warehouseId=$($target.id)" -Headers $staffAuth).total -ne 0) { throw 'Warehouse revocation exposed documents' }
    Assert-Status "$baseUrl/api/v1/admin/wms/stock-documents/$([guid]::NewGuid())" 'PUT' $staffAuth 404 $receiptBody
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/products/$($product.id)/publish" -Headers $auth | Out-Null
    $publicProducts = Invoke-RestMethod "$baseUrl/api/v1/products?category=stationery&q=WMS-$database&page=1&pageSize=1"
    if ($publicProducts.total -ne 1 -or $publicProducts.items[0].id -ne $product.id) { throw 'Public catalog filter or pagination failed' }
    $publicSellerProducts = Invoke-RestMethod "$baseUrl/api/v1/products?sellerId=$($seller.id)&q=WMS-$database"
    if ($publicSellerProducts.total -ne 1 -or $publicSellerProducts.items[0].sellerId -ne $seller.id) { throw 'Public seller filter failed' }
    $soldOutProduct = Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/products" -Headers $auth -ContentType 'application/json' -Body (@{ name = 'Sold out smoke product'; description = 'Zero stock catalog case'; category = 'stationery'; sellerId = $seller.id; variants = @(@{ sku = "EMPTY-$database"; name = 'Standard'; priceVnd = 1000; stock = 0 }) } | ConvertTo-Json -Depth 5)
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/products/$($soldOutProduct.id)/publish" -Headers $auth | Out-Null
    $soldOutView = Invoke-RestMethod "$baseUrl/api/v1/products/$($soldOutProduct.id)"
    if ($soldOutView.variants[0].stock -ne 0) { throw 'Sold-out product stock was wrong' }
    $book = Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/products" -Headers $auth -ContentType 'application/json' -Body (@{
        name = 'Reading sample smoke book'; description = 'Rights-gated sample'; category = 'books'; sellerId = $seller.id
        variants = @(@{ sku = "BOOK-$database"; name = 'Paperback'; priceVnd = 25000; stock = 0 })
    } | ConvertTo-Json -Depth 5)
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/products/$($book.id)/publish" -Headers $auth | Out-Null
    $slug = "reading-$($database.Replace('_', '-'))"
    $readingBody = @{ slug = $slug; title = 'Reading smoke'; author = 'Test author'; source = 'Permission record'; rightsBasis = 'Written permission held by publisher'; chapters = @(
        @{ number = 1; title = 'First'; content = 'First sample chapter.' },
        @{ number = 2; title = 'Second'; content = 'Second sample chapter.' }
    ) } | ConvertTo-Json -Depth 6
    Assert-Status "$baseUrl/api/v1/admin/reading-samples/$($book.id)" 'PUT' @{} 401 $readingBody
    Assert-Status "$baseUrl/api/v1/admin/reading-samples/$($book.id)" 'PUT' $staffAuth 403 $readingBody
    Assert-Status "$baseUrl/api/v1/admin/reading-samples/$($book.id)" 'PUT' $auth 400 '{"slug":"bad_slug","title":"x","author":"x","source":"x","rightsBasis":"x","chapters":[{"number":2,"title":"x","content":"x"}]}'
    Assert-Status "$baseUrl/api/v1/admin/reading-samples/$($book.id)" 'PUT' $catalogRoleAuth 400 (@{ slug = $slug; title = 'Reading smoke'; author = 'Test author'; source = 'Permission record'; rightsBasis = 'Written permission'; chapters = @(@{ number = 1; title = 'Empty'; content = '   ' }) } | ConvertTo-Json -Depth 5)
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/admin/reading-samples/$($book.id)" -Headers $catalogRoleAuth -ContentType 'application/json' -Body $readingBody | Out-Null
    Assert-Status "$baseUrl/api/v1/reading-samples/$slug" 'GET' @{} 404
    if ((Invoke-RestMethod "$baseUrl/api/v1/products/$($book.id)").readingSampleSlug) { throw 'Draft reading slug leaked in product' }
    Assert-Status "$baseUrl/api/v1/reading-samples/$slug/chapters/1" 'GET' @{} 404
    Assert-Status "$baseUrl/api/v1/admin/reading-samples/$($book.id)/publish" 'POST' $staffAuth 403
    Assert-Status "$baseUrl/api/v1/admin/reading-samples/$($book.id)/publish" 'POST' $catalogRoleAuth 403
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/reading-samples/$($book.id)/publish" -Headers $auth | Out-Null
    if ((Invoke-RestMethod "$baseUrl/api/v1/products/$($book.id)").readingSampleSlug -ne $slug) { throw 'Published reading slug missing in product' }
    $reading = Invoke-RestMethod "$baseUrl/api/v1/reading-samples/$slug"
    if (@($reading.chapters).Count -ne 2 -or $reading.chapters[0].number -ne 1 -or $reading.chapters[1].number -ne 2) { throw 'Reading chapter order was wrong' }
    if ((Invoke-RestMethod "$baseUrl/api/v1/reading-samples/$slug/chapters/2").content -ne 'Second sample chapter.') { throw 'Published reading content missing' }
    Assert-Status "$baseUrl/api/v1/reading-samples/$slug/chapters/3" 'GET' @{} 404
    if ((Invoke-RestMethod "$baseUrl/api/v1/reading-samples?q=Reading&page=1&pageSize=1").total -ne 1) { throw 'Reading search failed' }
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/products/$($book.id)/unpublish" -Headers $auth | Out-Null
    Assert-Status "$baseUrl/api/v1/reading-samples/$slug" 'GET' @{} 404
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/products/$($book.id)/publish" -Headers $auth | Out-Null
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/admin/reading-samples/$($book.id)" -Headers $auth -ContentType 'application/json' -Body $readingBody | Out-Null
    Assert-Status "$baseUrl/api/v1/reading-samples/$slug" 'GET' @{} 404
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/reading-samples/$($book.id)/publish" -Headers $auth | Out-Null
    Assert-Status "$baseUrl/api/v1/admin/reading-samples/$($book.id)/withdraw" 'POST' $catalogRoleAuth 403
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/reading-samples/$($book.id)/withdraw" -Headers $auth | Out-Null
    Assert-Status "$baseUrl/api/v1/reading-samples/$slug" 'GET' @{} 404
    if ((Invoke-RestMethod "$baseUrl/api/v1/products/$($book.id)").readingSampleSlug) { throw 'Withdrawn reading slug leaked in product' }
    $knowledgeId = [guid]::NewGuid()
    $knowledgeBody = @{ version = 0; title = 'Commerce knowledge smoke'; content = 'commerceknowledge return window is seven days'; sourceUrl = 'https://example.test/policy'; audience = 'public'; effectiveFrom = [DateTimeOffset]::UtcNow.AddMinutes(-1).ToString('o'); effectiveUntil = $null } | ConvertTo-Json
    Assert-Status "$baseUrl/api/v1/admin/knowledge/$knowledgeId" 'PUT' $staffAuth 403 $knowledgeBody
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/admin/knowledge/$knowledgeId" -Headers $auth -ContentType 'application/json' -Body $knowledgeBody | Out-Null
    if (@((Invoke-RestMethod "$baseUrl/api/v1/knowledge/search?q=commerceknowledge").items).Count -ne 0) { throw 'Draft knowledge leaked' }
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/knowledge/$knowledgeId/approve" -Headers $auth | Out-Null
    $knowledgeResult = (Invoke-RestMethod "$baseUrl/api/v1/knowledge/search?q=commerceknowledge").items
    if (@($knowledgeResult).Count -ne 1 -or $knowledgeResult[0].version -ne 1 -or -not $knowledgeResult[0].sourceUrl) { throw 'Approved knowledge search failed' }
    Assert-Status "$baseUrl/api/v1/admin/knowledge/$knowledgeId" 'PUT' $auth 409 $knowledgeBody
    $knowledgeEdit = @{ version = 1; title = 'Commerce knowledge smoke'; content = 'commerceknowledge updated policy'; sourceUrl = 'https://example.test/policy'; audience = 'public'; effectiveFrom = [DateTimeOffset]::UtcNow.AddMinutes(-1).ToString('o'); effectiveUntil = $null } | ConvertTo-Json
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/admin/knowledge/$knowledgeId" -Headers $auth -ContentType 'application/json' -Body $knowledgeEdit | Out-Null
    if (@((Invoke-RestMethod "$baseUrl/api/v1/knowledge/search?q=commerceknowledge").items).Count -ne 0) { throw 'Edited knowledge remained public before reapproval' }
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/knowledge/$knowledgeId/approve" -Headers $auth | Out-Null
    if ((Invoke-RestMethod "$baseUrl/api/v1/knowledge/search?q=commerceknowledge").items[0].version -ne 2) { throw 'Knowledge version was not incremented' }
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/knowledge/$knowledgeId/withdraw" -Headers $auth | Out-Null
    if (@((Invoke-RestMethod "$baseUrl/api/v1/knowledge/search?q=commerceknowledge").items).Count -ne 0) { throw 'Withdrawn knowledge leaked' }
    $history = Invoke-RestMethod "$baseUrl/api/v1/admin/knowledge/$knowledgeId/revisions" -Headers $auth
    if ($history.total -ne 5 -or @($history.items | Where-Object action -eq 'approved').Count -ne 2) { throw 'Knowledge revision history is incomplete' }
    $firstDraftRevision = $history.items | Where-Object { $_.version -eq 1 -and $_.action -eq 'draft_saved' }
    $historic = Invoke-RestMethod "$baseUrl/api/v1/admin/knowledge/$knowledgeId/revisions/$($firstDraftRevision.id)" -Headers $supportAuth
    if ($historic.snapshot.content -ne 'commerceknowledge return window is seven days' -or $historic.snapshot.status -ne 'draft' -or $historic.snapshot.version -ne 1 -or -not $historic.actorUserId) { throw 'Knowledge revision did not preserve original content and actor' }
    Assert-Status "$baseUrl/api/v1/admin/knowledge/$knowledgeId/revisions" 'GET' @{} 401
    Assert-Status "$baseUrl/api/v1/admin/knowledge/$knowledgeId/revisions" 'GET' $staffAuth 403
    Assert-Status "$baseUrl/api/v1/admin/knowledge/$knowledgeId/revisions/$($firstDraftRevision.id)" 'GET' $catalogRoleAuth 403
    Assert-Status "$baseUrl/api/v1/admin/knowledge/$([guid]::NewGuid())/revisions/$($firstDraftRevision.id)" 'GET' $auth 404
    $staffKnowledgeId = [guid]::NewGuid()
    $staffKnowledgeBody = @{ version = 0; title = 'Staff knowledge'; content = 'staffknowledge private procedure'; sourceUrl = 'https://example.test/staff'; audience = 'staff'; effectiveFrom = [DateTimeOffset]::UtcNow.AddMinutes(-1).ToString('o'); effectiveUntil = $null } | ConvertTo-Json
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/admin/knowledge/$staffKnowledgeId" -Headers $auth -ContentType 'application/json' -Body $staffKnowledgeBody | Out-Null
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/knowledge/$staffKnowledgeId/approve" -Headers $auth | Out-Null
    if (@((Invoke-RestMethod "$baseUrl/api/v1/knowledge/search?q=staffknowledge").items).Count -ne 0 -or @((Invoke-RestMethod "$baseUrl/api/v1/knowledge/search?q=staffknowledge" -Headers $staffAuth).items).Count -ne 0 -or @((Invoke-RestMethod "$baseUrl/api/v1/knowledge/search?q=staffknowledge" -Headers $auth).items).Count -ne 1) { throw 'Knowledge audience ACL failed' }
    & sqlcmd -S $pipeName -d $database -E -b -Q "UPDATE [commerce].[KnowledgeDocuments] SET EffectiveUntil=DATEADD(second,-1,SYSDATETIMEOFFSET()) WHERE Id='$staffKnowledgeId'" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Knowledge expiry fixture failed' }
    if (@((Invoke-RestMethod "$baseUrl/api/v1/knowledge/search?q=staffknowledge" -Headers $auth).items).Count -ne 0) { throw 'Expired knowledge leaked' }
    $cart = Invoke-RestMethod -Method Post "$baseUrl/api/v1/carts" -Headers $auth
    $emptyCart = Invoke-RestMethod "$baseUrl/api/v1/carts/$($cart.id)" -Headers $auth
    if (@($emptyCart.lines).Count -ne 0 -or $emptyCart.totalVnd -ne 0) { throw 'New cart was not empty' }
    Assert-Status "$baseUrl/api/v1/carts/$($cart.id)" 'GET' $staffAuth 404
    Assert-Status "$baseUrl/api/v1/carts/$($cart.id)/items/$variantId" 'PUT' $staffAuth 404 '{"quantity":1}'
    Assert-Status "$baseUrl/api/v1/carts/$($cart.id)/items/$variantId" 'PUT' $auth 400 '{"quantity":100}'
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/carts/$($cart.id)/items/$variantId" -Headers $auth -ContentType 'application/json' -Body '{"quantity":1}' | Out-Null
    $cartView = Invoke-RestMethod "$baseUrl/api/v1/carts/$($cart.id)" -Headers $auth
    if ($cartView.totalVnd -ne 12000 -or @($cartView.lines).Count -ne 1 -or -not $cartView.lines[0].available) { throw 'Cart price or availability was wrong' }
    $quoteBody = @{ cartId = $cart.id; deliveryAddress = @{ recipientName = 'Smoke Buyer'; phone = '0901234567'; addressLine = '1 Test Street'; ward = 'Test Ward'; district = 'Test District'; city = 'Ha Noi'; isDefault = $false } } | ConvertTo-Json -Depth 5
    try { $quote = Invoke-RestMethod -Method Post "$baseUrl/api/v1/checkout-quotes/" -Headers $auth -ContentType 'application/json' -Body $quoteBody }
    catch {
        $responseText = if ($_.Exception.Response) { (New-Object IO.StreamReader($_.Exception.Response.GetResponseStream())).ReadToEnd() } else { $_.Exception.Message }
        throw "Quote creation failed: $responseText"
    }
    if ($quote.subtotalVnd -ne 12000 -or $quote.shippingVnd -ne 0 -or $quote.totalVnd -ne 12000 -or @($quote.parcels).Count -ne 1 -or -not $quote.canCheckout) { throw 'Quote breakdown or availability was wrong' }
    Assert-Status "$baseUrl/api/v1/checkout-quotes/$($quote.quoteId)" 'GET' $staffAuth 404
    Assert-Status "$baseUrl/api/v1/checkout-quotes/$($quote.quoteId)" 'GET' $auth 200
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/carts/$($cart.id)/items/$variantId" -Headers $auth -ContentType 'application/json' -Body '{"quantity":2}' | Out-Null
    Assert-Status "$baseUrl/api/v1/checkout-quotes/$($quote.quoteId)" 'GET' $auth 409
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/carts/$($cart.id)/items/$variantId" -Headers $auth -ContentType 'application/json' -Body '{"quantity":7}' | Out-Null
    $splitQuote = Invoke-RestMethod -Method Post "$baseUrl/api/v1/checkout-quotes/" -Headers $auth -ContentType 'application/json' -Body $quoteBody
    if ($splitQuote.subtotalVnd -ne 84000 -or @($splitQuote.parcels).Count -ne 2 -or ($splitQuote.parcels | Measure-Object quantity -Sum).Sum -ne 7) { throw 'Multi-warehouse quote parcels were wrong' }
    $splitBatch = Invoke-RestMethod -Method Post "$baseUrl/api/v1/checkout-batches/" -Headers @{ Authorization = $auth.Authorization; 'Idempotency-Key' = [guid]::NewGuid().ToString('N') } -ContentType 'application/json' -Body (@{ quoteId = $splitQuote.quoteId; version = 1; paymentMethod = 'cash_on_delivery' } | ConvertTo-Json)
    if (@($splitBatch.orders).Count -ne 1) { throw 'Single-seller batch created multiple orders' }
    $splitShipments = (Invoke-RestMethod "$baseUrl/api/v1/orders/$($splitBatch.orders[0].id)/shipments" -Headers $auth).items
    if (@($splitShipments).Count -ne 2 -or ($splitShipments | ForEach-Object { $_.lines[0].quantity } | Measure-Object -Sum).Sum -ne 7) { throw 'Multi-warehouse shipment allocation was wrong' }
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/orders/$($splitBatch.orders[0].id)/cancel" -Headers $auth | Out-Null
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/carts/$($cart.id)/items/$variantId" -Headers $auth -ContentType 'application/json' -Body '{"quantity":1}' | Out-Null
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/products/$($sameSkuOtherSeller.id)/publish" -Headers $auth | Out-Null
    $otherVariantId = (Invoke-RestMethod "$baseUrl/api/v1/admin/products/$($sameSkuOtherSeller.id)" -Headers $auth).variants[0].id
    $stubProcess = Start-Process -FilePath python -ArgumentList @('ai-smoke-stub.py', '18093', $otherVariantId) -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $env:TEMP "$database-ai-stub.out") -RedirectStandardError (Join-Path $env:TEMP "$database-ai-stub.err")
    $env:Ai__Endpoint = 'http://127.0.0.1:18093/v1/chat/completions'
    $env:Ai__Model = 'smoke-stub'
    $env:Ai__TimeoutSeconds = '3'
    $aiProcess = Start-Process -FilePath dotnet -ArgumentList @($dll, '--urls', 'http://127.0.0.1:18094') -WorkingDirectory $project -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $env:TEMP "$database-ai.out") -RedirectStandardError (Join-Path $env:TEMP "$database-ai.err")
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        try { if ((Invoke-RestMethod 'http://127.0.0.1:18094/health/ready').status -eq 'ready') { break } }
        catch { Start-Sleep -Milliseconds 500 }
    }
    $aiLogin = Invoke-RestMethod -Method Post 'http://127.0.0.1:18094/api/v1/auth/login' -ContentType 'application/json' -Body (@{ email = $email; password = $password } | ConvertTo-Json)
    $aiResult = Invoke-RestMethod -Method Post 'http://127.0.0.1:18094/api/v1/assistant/recommend' -Headers @{ Authorization = "Bearer $($aiLogin.accessToken)" } -ContentType 'application/json' -Body '{"message":"Find other seller product"}'
    if (@($aiResult.products).Count -ne 1 -or $aiResult.products[0].variantId -ne $otherVariantId -or $aiResult.products[0].sellerId -ne $otherSeller.id) { throw 'AI confused seller-scoped duplicate SKU' }
    $aiHeaders = @{ Authorization = "Bearer $($aiLogin.accessToken)" }
    foreach ($providerFailure in @('malformed-provider','oversized-provider','streamed-oversized-provider','error-provider','redirect-provider')) {
        Assert-Status 'http://127.0.0.1:18094/api/v1/assistant/recommend' 'POST' $aiHeaders 502 (@{ message = $providerFailure } | ConvertTo-Json)
    }
    Assert-Status 'http://127.0.0.1:18094/api/v1/assistant/recommend' 'POST' $aiHeaders 504 '{"message":"timeout-provider"}'
    Add-Type -AssemblyName System.Net.Http
    $freshClient = New-Object System.Net.Http.HttpClient
    $freshClient.DefaultRequestHeaders.TryAddWithoutValidation('Authorization', $aiHeaders.Authorization) | Out-Null
    try {
        foreach ($freshMode in @('price', 'hidden')) {
            $priorRequests = (Invoke-RestMethod 'http://127.0.0.1:18093/state').freshRequests
            $freshContent = New-Object System.Net.Http.StringContent('{"message":"fresh-provider"}', [Text.Encoding]::UTF8, 'application/json')
            $freshTask = $freshClient.PostAsync('http://127.0.0.1:18094/api/v1/assistant/recommend', $freshContent)
            $started = $false
            for ($attempt = 0; $attempt -lt 20; $attempt++) {
                if ((Invoke-RestMethod 'http://127.0.0.1:18093/state').freshRequests -gt $priorRequests) { $started = $true; break }
                Start-Sleep -Milliseconds 50
            }
            if (-not $started) { throw 'AI stub did not observe the pending selection request' }
            if ($freshMode -eq 'price') {
                & sqlcmd -S $pipeName -d $database -E -b -Q "UPDATE [commerce].[ProductVariants] SET PriceVnd=13500 WHERE Id='$otherVariantId'" | Out-Null
                if ($LASTEXITCODE -ne 0) { throw 'AI price change fixture failed' }
            } else {
                Assert-Status "$baseUrl/api/v1/admin/products/$($sameSkuOtherSeller.id)/unpublish" 'POST' $auth 204
            }
            $freshResponse = $freshTask.GetAwaiter().GetResult()
            if ([int]$freshResponse.StatusCode -ne 200) { throw 'AI freshness request did not succeed' }
            $freshResult = $freshResponse.Content.ReadAsStringAsync().GetAwaiter().GetResult() | ConvertFrom-Json
            if ($freshMode -eq 'price') {
                if (@($freshResult.products).Count -ne 1 -or $freshResult.products[0].priceVnd -ne 13500) { throw 'AI returned stale price after provider wait' }
                & sqlcmd -S $pipeName -d $database -E -b -Q "UPDATE [commerce].[ProductVariants] SET PriceVnd=13000 WHERE Id='$otherVariantId'" | Out-Null
                if ($LASTEXITCODE -ne 0) { throw 'AI price fixture restore failed' }
            } else {
                if (@($freshResult.products).Count -ne 0) { throw 'AI returned a product unpublished during provider wait' }
                Assert-Status "$baseUrl/api/v1/admin/products/$($sameSkuOtherSeller.id)/publish" 'POST' $auth 204
            }
            $freshContent.Dispose()
            $freshResponse.Dispose()
        }
    } finally { $freshClient.Dispose() }
    $budgetProduct = Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/products/" -Headers $auth -ContentType 'application/json' -Body (@{ name = 'Gateway input budget'; description = ('x' * 4000); category = 'books'; sellerId = $seller.id; variants = @(1..100 | ForEach-Object { @{ sku = "AI-BUDGET-$database-$_"; name = 'Standard'; priceVnd = 1000; stock = 0 } }) } | ConvertTo-Json -Depth 6)
    Assert-Status "$baseUrl/api/v1/admin/products/$($budgetProduct.id)/publish" 'POST' $auth 204
    Assert-Status 'http://127.0.0.1:18094/api/v1/assistant/recommend' 'POST' $aiHeaders 503 '{"message":"Input size limit"}'
    Assert-Status "$baseUrl/api/v1/admin/products/$($budgetProduct.id)/unpublish" 'POST' $auth 204
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/carts/$($cart.id)/items/$otherVariantId" -Headers $auth -ContentType 'application/json' -Body '{"quantity":1}' | Out-Null
    $multiSellerQuote = Invoke-RestMethod -Method Post "$baseUrl/api/v1/checkout-quotes/" -Headers $auth -ContentType 'application/json' -Body $quoteBody
    if ($multiSellerQuote.subtotalVnd -ne 25000 -or @($multiSellerQuote.lines).Count -ne 2 -or @($multiSellerQuote.parcels | Select-Object -ExpandProperty sellerId -Unique).Count -ne 2) { throw 'Multi-seller quote breakdown was wrong' }
    Assert-Status "$baseUrl/api/v1/carts/$($cart.id)/checkout" 'POST' @{ Authorization = $auth.Authorization; 'Idempotency-Key' = [guid]::NewGuid().ToString('N') } 409
    $batchHeaders = @{ Authorization = $auth.Authorization; 'Idempotency-Key' = [guid]::NewGuid().ToString('N') }
    $batchBody = @{ quoteId = $multiSellerQuote.quoteId; version = 1; paymentMethod = 'cash_on_delivery' } | ConvertTo-Json
    Assert-Status "$baseUrl/api/v1/checkout-batches/" 'POST' @{ Authorization = $staffAuth.Authorization; 'Idempotency-Key' = [guid]::NewGuid().ToString('N') } 404 $batchBody
    $batchJobs = @(1, 2 | ForEach-Object {
        Start-Job -ScriptBlock {
            param($url, $headers, $body)
            Invoke-RestMethod -Method Post $url -Headers $headers -ContentType 'application/json' -Body $body
        } -ArgumentList "$baseUrl/api/v1/checkout-batches/", $batchHeaders, $batchBody
    })
    $batchJobs | Wait-Job | Out-Null
    $batchResults = @($batchJobs | Receive-Job)
    $batchJobs | Remove-Job
    if ($batchResults.Count -ne 2 -or $batchResults[0].batchId -ne $batchResults[1].batchId -or @($batchResults | Where-Object replayed).Count -ne 1) { throw 'Concurrent batch idempotency failed' }
    $batch = $batchResults | Where-Object { -not $_.replayed } | Select-Object -First 1
    if ($batch.totalVnd -ne 25000 -or @($batch.orders).Count -ne 2 -or ($batch.orders | Measure-Object totalVnd -Sum).Sum -ne 25000) { throw 'Multi-seller batch totals were wrong' }
    Assert-Status "$baseUrl/api/v1/checkout-quotes/$($multiSellerQuote.quoteId)" 'GET' $auth 409
    $batchReplay = Invoke-RestMethod -Method Post "$baseUrl/api/v1/checkout-batches/" -Headers $batchHeaders -ContentType 'application/json' -Body $batchBody
    if ($batchReplay.batchId -ne $batch.batchId -or -not $batchReplay.replayed) { throw 'Batch replay failed' }
    Assert-Status "$baseUrl/api/v1/checkout-batches/" 'POST' @{ Authorization = $auth.Authorization; 'Idempotency-Key' = [guid]::NewGuid().ToString('N') } 409 $batchBody
    $savedAddressBody = @{ recipientName = 'Saved Buyer'; phone = '0912345678'; addressLine = '12 Original Street'; ward = 'Ward A'; district = 'District B'; city = 'Ha Noi'; isDefault = $true } | ConvertTo-Json
    $savedAddress = Invoke-RestMethod -Method Post "$baseUrl/api/v1/me/addresses/" -Headers $auth -ContentType 'application/json' -Body $savedAddressBody
    $staffAddress = Invoke-RestMethod -Method Post "$baseUrl/api/v1/me/addresses/" -Headers $staffAuth -ContentType 'application/json' -Body $savedAddressBody
    $savedCart = Invoke-RestMethod -Method Post "$baseUrl/api/v1/carts" -Headers $auth
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/carts/$($savedCart.id)/items/$otherVariantId" -Headers $auth -ContentType 'application/json' -Body '{"quantity":1}' | Out-Null
    Assert-Status "$baseUrl/api/v1/checkout-quotes/" 'POST' $auth 404 (@{ cartId = $savedCart.id; addressId = $staffAddress.id } | ConvertTo-Json)
    Assert-Status "$baseUrl/api/v1/checkout-quotes/" 'POST' $auth 400 (@{ cartId = $savedCart.id; addressId = $savedAddress.id; deliveryAddress = @{ recipientName = 'Duplicate' } } | ConvertTo-Json -Depth 5)
    $savedQuote = Invoke-RestMethod -Method Post "$baseUrl/api/v1/checkout-quotes/" -Headers $auth -ContentType 'application/json' -Body (@{ cartId = $savedCart.id; addressId = $savedAddress.id } | ConvertTo-Json)
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/me/addresses/$($savedAddress.id)" -Headers $auth -ContentType 'application/json' -Body (@{ recipientName = 'Saved Buyer'; phone = '0912345678'; addressLine = '99 Changed Street'; ward = 'Ward A'; district = 'District B'; city = 'Ha Noi'; isDefault = $true } | ConvertTo-Json) | Out-Null
    $savedBatchHeaders = @{ Authorization = $auth.Authorization; 'Idempotency-Key' = [guid]::NewGuid().ToString('N') }
    $savedBatchBody = @{ quoteId = $savedQuote.quoteId; version = 1; paymentMethod = 'cash_on_delivery' } | ConvertTo-Json
    & sqlcmd -S $pipeName -d $database -E -b -Q "CREATE TRIGGER [commerce].[TR_CheckoutFailure] ON [commerce].[OrderItems] AFTER INSERT AS BEGIN THROW 51050, 'Checkout failure test', 1; END" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Checkout failure trigger setup failed' }
    Assert-Status "$baseUrl/api/v1/checkout-batches/" 'POST' $savedBatchHeaders 500 $savedBatchBody
    & sqlcmd -S $pipeName -d $database -E -b -Q "DROP TRIGGER [commerce].[TR_CheckoutFailure]; IF EXISTS (SELECT 1 FROM [commerce].[CheckoutBatches] WHERE QuoteId='$($savedQuote.quoteId)') THROW 51051, 'Failed checkout left a batch', 1; IF (SELECT Stock FROM [commerce].[ProductVariants] WHERE Id='$otherVariantId') <> 1 THROW 51052, 'Failed checkout changed stock', 1" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Checkout transaction did not roll back' }
    $savedBatch = Invoke-RestMethod -Method Post "$baseUrl/api/v1/checkout-batches/" -Headers $savedBatchHeaders -ContentType 'application/json' -Body $savedBatchBody
    Assert-Status "$baseUrl/api/v1/checkout-batches/" 'POST' $savedBatchHeaders 409 (@{ quoteId = $savedQuote.quoteId; version = 1; paymentMethod = 'card' } | ConvertTo-Json)
    $savedOrder = Invoke-RestMethod "$baseUrl/api/v1/orders/$($savedBatch.orders[0].id)" -Headers $auth
    if ($savedOrder.deliveryAddress.addressLine -ne '12 Original Street' -or $savedOrder.deliveryAddress.recipientName -ne 'Saved Buyer') { throw 'Saved address quote/order snapshot was not preserved' }
    Assert-Status "$baseUrl/api/v1/orders/$($savedBatch.orders[0].id)" 'GET' $staffAuth 404
    Assert-Status "$baseUrl/api/v1/checkout-batches/$($batch.batchId)" 'GET' $staffAuth 404
    foreach ($batchOrder in $batch.orders) {
        $detail = Invoke-RestMethod "$baseUrl/api/v1/orders/$($batchOrder.id)" -Headers $auth
        if ($detail.id -ne $batchOrder.id -or $detail.totalVnd -ne $batchOrder.totalVnd) { throw 'Split order detail was wrong' }
    }
    $firstOrder = $batch.orders | Where-Object sellerId -eq $seller.id
    $firstShipments = (Invoke-RestMethod "$baseUrl/api/v1/orders/$($firstOrder.id)/shipments" -Headers $auth).items
    if (@($firstShipments).Count -ne 1 -or $firstShipments[0].lines[0].quantity -ne 1) { throw 'Shipment allocation was wrong' }
    Assert-Status "$baseUrl/api/v1/orders/$($firstOrder.id)/shipments" 'GET' $staffAuth 404
    Assert-Status "$baseUrl/api/v1/admin/orders/$($firstOrder.id)/shipments" 'GET' $staffAuth 403
    Assert-Status "$baseUrl/api/v1/admin/shipments/$($firstShipments[0].id)/status" 'POST' $staffAuth 403 '{"toStatus":"preparing"}'
    Assert-Status "$baseUrl/api/v1/admin/shipments/$($firstShipments[0].id)/status" 'POST' $auth 400 '{"toStatus":"teleported"}'
    Assert-Status "$baseUrl/api/v1/admin/shipments/$($firstShipments[0].id)/status" 'POST' $auth 409 '{"toStatus":"delivered"}'
    foreach ($milestone in @('preparing','shipping','delivered')) {
        $shipmentResult = Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/shipments/$($firstShipments[0].id)/status" -Headers $auth -ContentType 'application/json' -Body (@{ toStatus = $milestone } | ConvertTo-Json)
        if ($shipmentResult.status -ne $milestone -or $shipmentResult.orderStatus -ne $milestone) { throw 'Shipment/order milestone mismatch' }
    }
    if (-not (Invoke-RestMethod "$baseUrl/api/v1/orders/$($firstOrder.id)" -Headers $auth).deliveredAt) { throw 'Order delivery timestamp missing' }
    $returnBody = @{ reason = 'Damaged cover'; lines = @(@{ variantId = $variantId; quantity = 1 }) } | ConvertTo-Json -Depth 5
    Assert-Status "$baseUrl/api/v1/orders/$($firstOrder.id)/returns/" 'POST' $staffAuth 404 $returnBody
    Assert-Status "$baseUrl/api/v1/orders/$($firstOrder.id)/returns/" 'POST' $auth 409 (@{ reason = 'Too many'; lines = @(@{ variantId = $variantId; quantity = 2 }) } | ConvertTo-Json -Depth 5)
    $returnCase = Invoke-RestMethod -Method Post "$baseUrl/api/v1/orders/$($firstOrder.id)/returns/" -Headers $auth -ContentType 'application/json' -Body $returnBody
    if ($returnCase.status -ne 'requested' -or $returnCase.lines[0].quantity -ne 1) { throw 'Return request was wrong' }
    Assert-Status "$baseUrl/api/v1/orders/$($firstOrder.id)/returns/" 'POST' $auth 409 $returnBody
    Assert-Status "$baseUrl/api/v1/admin/returns/$($returnCase.id)/decision" 'POST' $staffAuth 403 '{"status":"approved"}'
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/returns/$($returnCase.id)/decision" -Headers $auth -ContentType 'application/json' -Body '{"status":"rejected","note":"Need clearer evidence"}' | Out-Null
    $replacementReturn = Invoke-RestMethod -Method Post "$baseUrl/api/v1/orders/$($firstOrder.id)/returns/" -Headers $auth -ContentType 'application/json' -Body $returnBody
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/returns/$($replacementReturn.id)/decision" -Headers $auth -ContentType 'application/json' -Body '{"status":"approved","note":"Reviewed item evidence"}' | Out-Null
    Assert-Status "$baseUrl/api/v1/admin/returns/$($replacementReturn.id)/decision" 'POST' $auth 409 '{"status":"rejected"}'
    if ((Invoke-RestMethod "$baseUrl/api/v1/admin/returns/?status=approved" -Headers $auth).total -ne 1) { throw 'Admin return filter failed' }
    & sqlcmd -S $pipeName -d $database -E -b -Q "UPDATE [commerce].[Orders] SET DeliveredAt=DATEADD(day,-8,SYSDATETIMEOFFSET()) WHERE Id='$($firstOrder.id)'" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Return-window fixture failed' }
    Assert-Status "$baseUrl/api/v1/orders/$($firstOrder.id)/returns/" 'POST' $auth 409 $returnBody
    $otherOrder = $batch.orders | Where-Object sellerId -eq $otherSeller.id
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/orders/$($otherOrder.id)/cancel" -Headers $auth | Out-Null
    if ((Invoke-RestMethod "$baseUrl/api/v1/orders/$($otherOrder.id)" -Headers $auth).status -ne 'cancelled') { throw 'Split order cancellation failed' }
    if ((Invoke-RestMethod "$baseUrl/api/v1/admin/products/$($sameSkuOtherSeller.id)" -Headers $auth).variants[0].stock -ne 1) { throw 'Split order stock was not restored without affecting the saved-address order' }
    $outboxSql = "IF (SELECT COUNT(*) FROM [commerce].[CommerceOutboxEvents] WHERE Type='order_placed' AND AggregateId IN ('$($firstOrder.id)','$($otherOrder.id)')) <> 2 THROW 51030, 'Missing transactional order events', 1; IF (SELECT COUNT(*) FROM [commerce].[CommerceOutboxEvents] WHERE Type='shipment_status_changed' AND AggregateId='$($firstShipments[0].id)') <> 3 THROW 51031, 'Missing shipment events', 1; IF NOT EXISTS (SELECT 1 FROM [commerce].[CommerceOutboxEvents] WHERE Type='order_cancelled' AND AggregateId='$($otherOrder.id)') THROW 51032, 'Missing cancellation event', 1; IF EXISTS (SELECT 1 FROM [commerce].[CommerceOutboxEvents] WHERE PayloadJson LIKE '%Smoke Buyer%' OR PayloadJson LIKE '%0901234567%') THROW 51033, 'PII leaked to outbox', 1"
    & sqlcmd -S $pipeName -d $database -E -b -Q $outboxSql | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Outbox audit failed' }
    $postSaleEvents = @()
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        $postSaleEvents = @((Invoke-RestMethod "$baseUrl/api/v1/notifications/" -Headers $auth).items | Where-Object orderId -eq $firstOrder.id)
        if (@($postSaleEvents | Where-Object type -eq 'shipment_status_changed').Count -eq 3 -and
            @($postSaleEvents | Where-Object type -eq 'return_decided').Count -eq 2) { break }
        Start-Sleep -Milliseconds 500
    }
    if (@($postSaleEvents | Where-Object type -eq 'shipment_status_changed').Count -ne 3 -or
        @($postSaleEvents | Where-Object type -eq 'return_decided').Count -ne 2) { throw 'Post-sale notifications were not delivered' }
    if (@((Invoke-RestMethod "$baseUrl/api/v1/carts/$($cart.id)" -Headers $auth).lines).Count -ne 0) { throw 'Batch did not clear cart' }
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/carts/$($cart.id)/items/$variantId" -Headers $auth -ContentType 'application/json' -Body '{"quantity":1}' | Out-Null
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/carts/$($cart.id)/items/$otherVariantId" -Headers $auth -ContentType 'application/json' -Body '{"quantity":0}' | Out-Null
    $priceQuote = Invoke-RestMethod -Method Post "$baseUrl/api/v1/checkout-quotes/" -Headers $auth -ContentType 'application/json' -Body $quoteBody
    & sqlcmd -S $pipeName -d $database -E -b -Q "UPDATE [commerce].[ProductVariants] SET PriceVnd=13000 WHERE Id='$variantId'" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Price update fixture failed' }
    Assert-Status "$baseUrl/api/v1/checkout-quotes/$($priceQuote.quoteId)" 'GET' $auth 409
    & sqlcmd -S $pipeName -d $database -E -b -Q "UPDATE [commerce].[ProductVariants] SET PriceVnd=12000 WHERE Id='$variantId'" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Price reset fixture failed' }
    $expiryQuote = Invoke-RestMethod -Method Post "$baseUrl/api/v1/checkout-quotes/" -Headers $auth -ContentType 'application/json' -Body $quoteBody
    & sqlcmd -S $pipeName -d $database -E -b -Q "UPDATE [commerce].[CheckoutQuotes] SET CreatedAt=DATEADD(minute,-20,SYSDATETIMEOFFSET()), ExpiresAt=DATEADD(minute,-10,SYSDATETIMEOFFSET()) WHERE Id='$($expiryQuote.quoteId)'" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Quote expiry fixture failed' }
    Assert-Status "$baseUrl/api/v1/checkout-quotes/$($expiryQuote.quoteId)" 'GET' $auth 409
    $checkoutHeaders = @{ Authorization = $auth.Authorization; 'Idempotency-Key' = [guid]::NewGuid().ToString('N') }
    $order = Invoke-RestMethod -Method Post "$baseUrl/api/v1/carts/$($cart.id)/checkout" -Headers $checkoutHeaders
    $replay = Invoke-RestMethod -Method Post "$baseUrl/api/v1/carts/$($cart.id)/checkout" -Headers $checkoutHeaders
    if ($replay.id -ne $order.id -or -not $replay.replayed) { throw 'Checkout replay failed' }
    Assert-Status "$baseUrl/api/v1/orders/$($order.id)" 'GET' $staffAuth 404
    Assert-Status "$baseUrl/api/v1/orders/$($order.id)/cancel" 'POST' $staffAuth 404
    if ((Invoke-RestMethod "$baseUrl/api/v1/orders/$($order.id)" -Headers $auth).id -ne $order.id) { throw 'Order owner could not read order' }
    $notification = $null
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        $feed = Invoke-RestMethod "$baseUrl/api/v1/notifications/" -Headers $auth
        $notification = @($feed.items | Where-Object { $_.orderId -eq $order.id -and $_.type -eq 'order_placed' } | Select-Object -First 1)
        if ($notification.Count -eq 1) { $notification = $notification[0]; break }
        Start-Sleep -Milliseconds 500
    }
    if (-not $notification -or $feed.unreadCount -lt 1) { throw 'Outbox did not deliver owner notification' }
    Assert-Status "$baseUrl/api/v1/notifications/$($notification.eventId)/read" 'POST' $staffAuth 404
    Assert-Status "$baseUrl/api/v1/notifications/$($notification.eventId)/read" 'POST' $auth 204
    Assert-Status "$baseUrl/api/v1/notifications/$($notification.eventId)/read" 'POST' $auth 204
    $afterRead = Invoke-RestMethod "$baseUrl/api/v1/notifications/" -Headers $auth
    if (-not @($afterRead.items | Where-Object { $_.eventId -eq $notification.eventId -and $_.readAt }).Count) { throw 'Notification read state was not saved' }
    & sqlcmd -S $pipeName -d $database -E -b -Q "UPDATE [commerce].[CommerceOutboxEvents] SET DispatchedAt=NULL WHERE Id='$($notification.eventId)'" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Outbox replay fixture failed' }
    Start-Sleep -Seconds 2
    $afterReplay = Invoke-RestMethod "$baseUrl/api/v1/notifications/" -Headers $auth
    if (@($afterReplay.items | Where-Object eventId -eq $notification.eventId).Count -ne 1) { throw 'Outbox duplicate notification' }
    $poisonId = [guid]::NewGuid()
    & sqlcmd -S $pipeName -d $database -E -b -Q "INSERT INTO [commerce].[CommerceOutboxEvents] (Id,Type,AggregateId,PayloadJson,OccurredAt,Attempts) VALUES ('$poisonId','unsupported_test','$($order.id)','{}',SYSDATETIMEOFFSET(),4)" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Dead-letter fixture failed' }
    $dead = $null
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        $dead = @((Invoke-RestMethod "$baseUrl/api/v1/admin/outbox/dead-letters" -Headers $auth).items | Where-Object id -eq "$poisonId")
        if ($dead.Count -eq 1) { break }
        Start-Sleep -Milliseconds 500
    }
    if ($dead.Count -ne 1 -or $dead[0].attempts -ne 5 -or $dead[0].lastError -ne 'unsupported_event') { throw 'Dead-letter state was wrong' }
    Assert-Status "$baseUrl/api/v1/admin/outbox/$poisonId/replay" 'POST' $staffAuth 403
    Assert-Status "$baseUrl/api/v1/admin/outbox/$poisonId/replay" 'POST' $auth 202
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/carts/$($cart.id)/items/$variantId" -Headers $auth -ContentType 'application/json' -Body '{"quantity":1}' | Out-Null
    Assert-Status "$baseUrl/api/v1/carts/$($cart.id)/checkout" 'POST' $checkoutHeaders 409
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/products/$($product.id)/unpublish" -Headers $auth | Out-Null
    Assert-Status "$baseUrl/api/v1/products/$($product.id)" 'GET' @{} 404
    $hiddenCart = Invoke-RestMethod "$baseUrl/api/v1/carts/$($cart.id)" -Headers $auth
    if ($hiddenCart.lines[0].available) { throw 'Unpublished product remained available in cart' }
    Assert-Status "$baseUrl/api/v1/carts/$($cart.id)/items/$variantId" 'PUT' $auth 404 '{"quantity":2}'
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/carts/$($cart.id)/items/$variantId" -Headers $auth -ContentType 'application/json' -Body '{"quantity":0}' | Out-Null
    if (@((Invoke-RestMethod "$baseUrl/api/v1/carts/$($cart.id)" -Headers $auth).lines).Count -ne 0) { throw 'Cart item deletion failed' }
    $catalogProductBody = @{ name = 'Catalog draft'; description = 'Role-scoped product'; category = 'books'; sellerId = $seller.id; variants = @(@{ sku = "CAT-$database"; name = 'Standard'; priceVnd = 45000; stock = 0; attributes = @{ format = 'paperback'; language = 'vi' } }) } | ConvertTo-Json -Depth 6
    Assert-Status "$baseUrl/api/v1/admin/products/" 'POST' $catalogRoleAuth 400 (@{ name = 'Invalid variant'; description = 'Bad attribute'; category = 'books'; sellerId = $seller.id; variants = @(@{ sku = "BAD-$database"; name = 'Standard'; priceVnd = 45000; stock = 0; attributes = @{ BadKey = 'x' } }) } | ConvertTo-Json -Depth 6)
    Assert-Status "$baseUrl/api/v1/admin/products/" 'POST' $supportAuth 403 $catalogProductBody
    Assert-Status "$baseUrl/api/v1/admin/products/" 'POST' $staffAuth 403 $catalogProductBody
    $catalogProduct = Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/products/" -Headers $catalogRoleAuth -ContentType 'application/json' -Body $catalogProductBody
    if ($catalogProduct.isPublished) { throw 'New catalog product was not a draft' }
    Assert-Status "$baseUrl/api/v1/products/$($catalogProduct.id)" 'GET' @{} 404
    Assert-Status "$baseUrl/api/v1/admin/products/$($catalogProduct.id)" 'PUT' $catalogRoleAuth 204 '{"name":"Catalog published","description":"Updated by catalog manager","category":"books"}'
    Assert-Status "$baseUrl/api/v1/admin/products/$($catalogProduct.id)/publish" 'POST' $catalogRoleAuth 204
    $publishedProduct = Invoke-RestMethod "$baseUrl/api/v1/products/$($catalogProduct.id)"
    if ($publishedProduct.name -ne 'Catalog published' -or $publishedProduct.variants[0].attributes.format -ne 'paperback' -or $publishedProduct.variants[0].attributes.language -ne 'vi') { throw 'Catalog manager publish/variant attributes failed' }
    $listedProduct = (Invoke-RestMethod "$baseUrl/api/v1/products?category=books&sellerId=$($seller.id)&q=Catalog%20published").items[0]
    if ($listedProduct.id -ne $catalogProduct.id -or $listedProduct.variants[0].attributes.format -ne 'paperback') { throw 'Variant attributes were absent from catalog list' }
    Assert-Status "$baseUrl/api/v1/admin/products/$($catalogProduct.id)/unpublish" 'POST' $catalogRoleAuth 204
    Assert-Status "$baseUrl/api/v1/products/$($catalogProduct.id)" 'GET' @{} 404
    $raceProduct = Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/products/" -Headers $auth -ContentType 'application/json' -Body (@{ name = 'Last item'; description = 'Concurrent checkout'; category = 'stationery'; sellerId = $seller.id; variants = @(@{ sku = "RACE-$database"; name = 'Only one'; priceVnd = 9000; stock = 1 }) } | ConvertTo-Json -Depth 5)
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/products/$($raceProduct.id)/publish" -Headers $auth | Out-Null
    $raceVariant = (Invoke-RestMethod "$baseUrl/api/v1/products/$($raceProduct.id)").variants[0].id
    $raceQuotes = @(foreach ($buyerHeaders in @($auth, $supportAuth)) {
        $raceCart = Invoke-RestMethod -Method Post "$baseUrl/api/v1/carts" -Headers $buyerHeaders
        Invoke-RestMethod -Method Put "$baseUrl/api/v1/carts/$($raceCart.id)/items/$raceVariant" -Headers $buyerHeaders -ContentType 'application/json' -Body '{"quantity":1}' | Out-Null
        $raceQuote = Invoke-RestMethod -Method Post "$baseUrl/api/v1/checkout-quotes/" -Headers $buyerHeaders -ContentType 'application/json' -Body (@{ cartId = $raceCart.id; deliveryAddress = @{ recipientName = 'Race Buyer'; phone = '0912345678'; addressLine = '1 Race Street'; district = 'District'; city = 'Ha Noi' } } | ConvertTo-Json -Depth 5)
        @{ auth = $buyerHeaders; quoteId = $raceQuote.quoteId }
    })
    $raceJobs = @($raceQuotes | ForEach-Object {
        Start-Job -ScriptBlock {
            param($url, $buyer, $quoteId)
            $headers = @{ Authorization = $buyer.Authorization; 'Idempotency-Key' = [guid]::NewGuid().ToString('N') }
            try {
                $response = Invoke-WebRequest -Method Post $url -Headers $headers -ContentType 'application/json' -Body (@{ quoteId = $quoteId; version = 1; paymentMethod = 'cash_on_delivery' } | ConvertTo-Json) -UseBasicParsing
                @{ status = [int]$response.StatusCode; body = $response.Content; auth = $buyer }
            } catch {
                if (-not $_.Exception.Response) { throw }
                @{ status = [int]$_.Exception.Response.StatusCode; body = ''; auth = $buyer }
            }
        } -ArgumentList "$baseUrl/api/v1/checkout-batches/", $_.auth, $_.quoteId
    })
    $raceJobs | Wait-Job | Out-Null
    $raceResults = @($raceJobs | Receive-Job -ErrorAction Stop)
    $raceJobs | Remove-Job
    if (@($raceResults | Where-Object status -eq 201).Count -ne 1 -or @($raceResults | Where-Object status -eq 409).Count -ne 1) { throw 'Last-item checkout did not produce one success and one conflict' }
    $winner = $raceResults | Where-Object status -eq 201
    $raceOrderId = ($winner.body | ConvertFrom-Json).orders[0].id
    if ((Invoke-RestMethod "$baseUrl/api/v1/products/$($raceProduct.id)").variants[0].stock -ne 0) { throw 'Last-item stock was oversold' }
    Assert-Status "$baseUrl/api/v1/orders/$raceOrderId/cancel" 'POST' $winner.auth 204
    Assert-Status "$baseUrl/api/v1/orders/$raceOrderId/cancel" 'POST' $winner.auth 409
    if ((Invoke-RestMethod "$baseUrl/api/v1/products/$($raceProduct.id)").variants[0].stock -ne 1) { throw 'Repeated cancellation restored stock twice' }
    $ttlCart = Invoke-RestMethod -Method Post "$baseUrl/api/v1/carts" -Headers $auth
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/carts/$($ttlCart.id)/items/$raceVariant" -Headers $auth -ContentType 'application/json' -Body '{"quantity":1}' | Out-Null
    $ttlQuote = Invoke-RestMethod -Method Post "$baseUrl/api/v1/checkout-quotes/" -Headers $auth -ContentType 'application/json' -Body (@{ cartId = $ttlCart.id; deliveryAddress = @{ recipientName = 'TTL Buyer'; phone = '0912345678'; addressLine = '1 TTL Street'; district = 'District'; city = 'Ha Noi' } } | ConvertTo-Json -Depth 5)
    $lockConnection = New-Object System.Data.SqlClient.SqlConnection($env:ConnectionStrings__Commerce)
    $lockConnection.Open()
    $lockTransaction = $lockConnection.BeginTransaction()
    Add-Type -AssemblyName System.Net.Http
    $ttlClient = New-Object System.Net.Http.HttpClient
    try {
        $lockCommand = $lockConnection.CreateCommand()
        $lockCommand.Transaction = $lockTransaction
        $lockCommand.CommandText = "UPDATE [commerce].[CheckoutQuotes] SET ExpiresAt=DATEADD(second,3,SYSDATETIMEOFFSET()) WHERE Id='$($ttlQuote.quoteId)'; SELECT Id FROM [commerce].[ProductVariants] WITH (UPDLOCK,HOLDLOCK) WHERE Id='$raceVariant'"
        $lockCommand.ExecuteScalar() | Out-Null
        # Publish the deadline before taking the variant lock on a separate transaction.
        $lockTransaction.Commit()
        $lockTransaction = $lockConnection.BeginTransaction()
        $lockCommand.Transaction = $lockTransaction
        $lockCommand.CommandText = "SELECT Id FROM [commerce].[ProductVariants] WITH (UPDLOCK,HOLDLOCK) WHERE Id='$raceVariant'"
        $lockCommand.ExecuteScalar() | Out-Null
        $ttlClient.DefaultRequestHeaders.TryAddWithoutValidation('Authorization', $auth.Authorization) | Out-Null
        $ttlClient.DefaultRequestHeaders.TryAddWithoutValidation('Idempotency-Key', [guid]::NewGuid().ToString('N')) | Out-Null
        $ttlContent = New-Object System.Net.Http.StringContent((@{ quoteId = $ttlQuote.quoteId; version = 1; paymentMethod = 'cash_on_delivery' } | ConvertTo-Json), [Text.Encoding]::UTF8, 'application/json')
        $ttlTask = $ttlClient.PostAsync("$baseUrl/api/v1/checkout-batches/", $ttlContent)
        $blocked = $false
        $lockCommand.CommandText = 'SELECT COUNT(*) FROM sys.dm_exec_requests WHERE blocking_session_id=@@SPID'
        for ($attempt = 0; $attempt -lt 20; $attempt++) {
            if ([int]$lockCommand.ExecuteScalar() -gt 0) { $blocked = $true; break }
            Start-Sleep -Milliseconds 100
        }
        if (-not $blocked) { throw 'Checkout was not observed waiting for the SQL variant lock' }
        Start-Sleep -Seconds 4
        $lockTransaction.Commit()
        $ttlResponse = $ttlTask.GetAwaiter().GetResult()
        $ttlResult = $ttlResponse.Content.ReadAsStringAsync().GetAwaiter().GetResult() | ConvertFrom-Json
        if ([int]$ttlResponse.StatusCode -ne 409 -or $ttlResult.title -ne 'quote_expired') { throw 'Quote that expired while waiting for SQL lock was accepted' }
    } finally {
        $lockTransaction.Dispose()
        $lockConnection.Dispose()
        $ttlClient.Dispose()
    }
    $expiryCart = Invoke-RestMethod -Method Post "$baseUrl/api/v1/carts" -Headers $auth
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/carts/$($expiryCart.id)/items/$raceVariant" -Headers $auth -ContentType 'application/json' -Body '{"quantity":1}' | Out-Null
    $expiryOrder = Invoke-RestMethod -Method Post "$baseUrl/api/v1/carts/$($expiryCart.id)/checkout" -Headers @{ Authorization = $auth.Authorization; 'Idempotency-Key' = [guid]::NewGuid().ToString('N') }
    & sqlcmd -S $pipeName -d $database -E -b -Q "UPDATE [commerce].[Orders] SET ExpiresAt=DATEADD(second,-1,SYSDATETIMEOFFSET()) WHERE Id='$($expiryOrder.id)'" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Order expiry fixture failed' }
    $expired = $false
    for ($attempt = 0; $attempt -lt 70; $attempt++) {
        if ((Invoke-RestMethod "$baseUrl/api/v1/orders/$($expiryOrder.id)" -Headers $auth).status -eq 'expired') { $expired = $true; break }
        Start-Sleep -Milliseconds 500
    }
    if (-not $expired) { throw 'Expiry worker did not expire order' }
    Assert-Status "$baseUrl/api/v1/orders/$($expiryOrder.id)/cancel" 'POST' $auth 409
    if ((Invoke-RestMethod "$baseUrl/api/v1/products/$($raceProduct.id)").variants[0].stock -ne 1) { throw 'Expired order did not restore stock exactly once' }
    & sqlcmd -S $pipeName -d $database -E -b -Q "IF EXISTS (SELECT 1 FROM [commerce].[ProductVariants] v WHERE v.Stock <> COALESCE((SELECT SUM(s.Quantity) FROM [commerce].[WarehouseStocks] s WHERE s.VariantId=v.Id),0) OR v.Stock <> COALESCE((SELECT SUM(m.Delta) FROM [commerce].[InventoryMovements] m WHERE m.VariantId=v.Id),0)) THROW 51060, 'Global stock reconciliation failed', 1; IF EXISTS (SELECT 1 FROM [commerce].[WarehouseStocks] s WHERE s.Quantity <> COALESCE((SELECT SUM(m.Delta) FROM [commerce].[WarehouseMovements] m WHERE m.VariantId=s.VariantId AND m.WarehouseId=s.WarehouseId),0)) THROW 51061, 'Warehouse ledger reconciliation failed', 1" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Stock ledger reconciliation failed' }
    if ((Invoke-RestMethod "$baseUrl/api/v1/admin/inventory/reconciliation?mismatchesOnly=true" -Headers $auth).total -ne 0) { throw 'Reconciliation API found discrepancies after checkout/cancellation/expiry' }
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/staff/$($staffAccount.id)/roles" -Headers $auth -ContentType 'application/json' -Body '{"role":"CatalogManager","enabled":true}' | Out-Null
    $catalogLogin = Invoke-RestMethod -Method Post "$baseUrl/api/v1/auth/login" -ContentType 'application/json' -Body (@{ email = $staffEmail; password = $password } | ConvertTo-Json)
    $catalogAuth = @{ Authorization = "Bearer $($catalogLogin.accessToken)" }
    Assert-Status "$baseUrl/api/v1/admin/products/" 'GET' $catalogAuth 200
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/staff/$($staffAccount.id)/roles" -Headers $auth -ContentType 'application/json' -Body '{"role":"CatalogManager","enabled":false}' | Out-Null
    Assert-Status "$baseUrl/api/v1/admin/products/" 'GET' $catalogAuth 401
    Assert-Status "$baseUrl/api/v1/auth/me" 'GET' $catalogAuth 401
    $activeLogin = Invoke-RestMethod -Method Post "$baseUrl/api/v1/auth/login" -ContentType 'application/json' -Body (@{ email = $staffEmail; password = $password } | ConvertTo-Json)
    $activeAuth = @{ Authorization = "Bearer $($activeLogin.accessToken)" }
    Assert-Status "$baseUrl/api/v1/auth/me" 'GET' $activeAuth 200
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/staff/$($staffAccount.id)/lock" -Headers $auth -ContentType 'application/json' -Body '{"locked":true}' | Out-Null
    Assert-Status "$baseUrl/api/v1/auth/me" 'GET' $activeAuth 401
    if ($login.expiresIn -ne 900 -or -not $login.refreshToken) { throw 'Bearer token lifetime configuration failed' }
    Assert-Status "$baseUrl/api/v1/auth/me" 'GET' $auth 200
    Stop-Process -Id $apiProcess.Id -Force
    Wait-Process -Id $apiProcess.Id -ErrorAction SilentlyContinue
    $apiProcess = Start-Process -FilePath dotnet -ArgumentList @($dll, '--urls', $baseUrl) -WorkingDirectory $project -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath
    $ready = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        try { $ready = (Invoke-RestMethod "$baseUrl/health/ready").status -eq 'ready'; if ($ready) { break } }
        catch { Start-Sleep -Milliseconds 500 }
    }
    if (-not $ready) { throw 'API did not restart' }
    Assert-Status "$baseUrl/api/v1/auth/me" 'GET' $auth 200
    $refreshed = Invoke-RestMethod -Method Post "$baseUrl/api/v1/auth/refresh" -ContentType 'application/json' -Body (@{ refreshToken = $login.refreshToken } | ConvertTo-Json)
    Assert-Status "$baseUrl/api/v1/auth/me" 'GET' @{ Authorization = "Bearer $($refreshed.accessToken)" } 200
    Assert-Status "$baseUrl/api/v1/auth/logout" 'POST' @{ Authorization = "Bearer $($refreshed.accessToken)" } 204
    Assert-Status "$baseUrl/api/v1/auth/me" 'GET' @{ Authorization = "Bearer $($refreshed.accessToken)" } 401
    Assert-Status "$baseUrl/api/v1/auth/refresh" 'POST' @{} 401 (@{ refreshToken = $refreshed.refreshToken } | ConvertTo-Json)
    "PASS: SQL Server migration, role matrix, seller approval, WMS, reading, knowledge ACL, checkout rollback/idempotency, shipment/return states, outbox, AI variant selection, auth isolation and restart"
}
finally {
    if ($aiProcess -and -not $aiProcess.HasExited) { Stop-Process -Id $aiProcess.Id -Force }
    if ($stubProcess -and -not $stubProcess.HasExited) { Stop-Process -Id $stubProcess.Id -Force }
    if ($apiProcess -and -not $apiProcess.HasExited) { Stop-Process -Id $apiProcess.Id -Force }
    if ($database -match '^net108khai_wmstest_[a-f0-9]{12}$') {
        $pipeName = (sqllocaldb info MSSQLLocalDB | Select-String 'Instance pipe name:' | ForEach-Object { $_.ToString().Split(':', 2)[1].Trim() })
        if ($pipeName) { & sqlcmd -S $pipeName -E -Q "IF DB_ID(N'$database') IS NOT NULL BEGIN ALTER DATABASE [$database] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [$database] END" | Out-Null }
    }
    Remove-Item -LiteralPath $stdoutPath, $stderrPath -ErrorAction SilentlyContinue
    Remove-Item Env:Bootstrap__AdminEmail, Env:Bootstrap__AdminPassword -ErrorAction SilentlyContinue
    $env:Ai__Endpoint = $oldAiEndpoint
    $env:Ai__Model = $oldAiModel
    $env:Ai__TimeoutSeconds = $oldAiTimeout
}
