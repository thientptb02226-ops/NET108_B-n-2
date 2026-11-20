$ErrorActionPreference = 'Stop'
$project = Join-Path $PSScriptRoot '..\src\Net108Khai.Api'
$database = 'net108khai_addrtest_' + [guid]::NewGuid().ToString('N').Substring(0, 12)
$baseUrl = 'http://127.0.0.1:18081'
$env:ASPNETCORE_ENVIRONMENT = 'Development'
$env:ConnectionStrings__Commerce = "Server=(localdb)\mssqllocaldb;Database=$database;Trusted_Connection=True;TrustServerCertificate=True"
$env:Smtp__Host = 'localhost'
$password = 'Addr!Aa1' + [guid]::NewGuid().ToString('N')
$apiProcess = $null
$stdoutPath = Join-Path $env:TEMP "$database-out.log"
$stderrPath = Join-Path $env:TEMP "$database-err.log"

function Assert-HttpStatus([string]$Url, [string]$Method, [hashtable]$Headers, [int]$Expected, [string]$Body = '') {
    try {
        $options = @{ Uri = $Url; Method = $Method; Headers = $Headers; UseBasicParsing = $true }
        if ($Body) { $options.Body = $Body; $options.ContentType = 'application/json' }
        $response = Invoke-WebRequest @options
        $status = [int]$response.StatusCode
    } catch {
        if (-not $_.Exception.Response) { throw }
        $status = [int]$_.Exception.Response.StatusCode
    }
    if ($status -ne $Expected) { throw "Expected $Expected, got $status for $Method $Url" }
}

try {
    & dotnet run --project $project --configuration Release --no-build --no-launch-profile -- --migrate | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Migration failed' }

    $emails = @("address-a-$database@example.test", "address-b-$database@example.test")
    foreach ($email in $emails) {
        $env:Bootstrap__AdminEmail = $email
        $env:Bootstrap__AdminPassword = $password
        & dotnet run --project $project --configuration Release --no-build --no-launch-profile -- --bootstrap-admin | Out-Null
        if ($LASTEXITCODE -ne 0) { throw 'Test account setup failed' }
    }

    $dll = Join-Path $project 'bin\Release\net10.0\Net108Khai.Api.dll'
    $apiProcess = Start-Process -FilePath dotnet -ArgumentList @($dll, '--urls', $baseUrl) -WorkingDirectory $project -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath
    $ready = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        try { $ready = (Invoke-RestMethod "$baseUrl/health/ready").status -eq 'ready'; if ($ready) { break } }
        catch { Start-Sleep -Milliseconds 500 }
    }
    if (-not $ready) { throw 'Test API did not become ready' }

    $tokens = foreach ($email in $emails) {
        $login = Invoke-RestMethod -Method Post "$baseUrl/api/v1/auth/login" -ContentType 'application/json' -Body (@{ email = $email; password = $password } | ConvertTo-Json)
        $login.accessToken
    }
    $first = @{ Authorization = "Bearer $($tokens[0])" }
    $second = @{ Authorization = "Bearer $($tokens[1])" }
    $url = "$baseUrl/api/v1/me/addresses"
    Assert-HttpStatus $url 'GET' @{} 401
    Assert-HttpStatus $url 'POST' $first 400 '{"recipientName":"","phone":"abc"}'

    $body = @{ recipientName = 'Nguyen An'; phone = '0987 654 321'; addressLine = 'So 12 duong Khai'; district = 'Dong Da'; city = 'Ha Noi'; isDefault = $false } | ConvertTo-Json
    $created = Invoke-RestMethod -Method Post $url -Headers $first -ContentType 'application/json' -Body $body
    if (-not $created.id -or -not $created.isDefault -or $created.phone -ne '0987654321') { throw 'First address was not saved as default' }
    Assert-HttpStatus "$url/$($created.id)" 'GET' $second 404
    Assert-HttpStatus "$url/$($created.id)" 'PUT' $second 404 $body
    Assert-HttpStatus "$url/$($created.id)" 'DELETE' $second 404

    $other = @{ recipientName = 'Nguyen An'; phone = '0912345678'; addressLine = 'Toa A'; district = 'Cau Giay'; city = 'Ha Noi'; isDefault = $true } | ConvertTo-Json
    $createdOther = Invoke-RestMethod -Method Post $url -Headers $first -ContentType 'application/json' -Body $other
    $addresses = Invoke-RestMethod $url -Headers $first
    if (@($addresses.items).Count -ne 2 -or @($addresses.items | Where-Object isDefault).Count -ne 1 -or -not $createdOther.isDefault) { throw 'Default address invariant failed' }

    $updated = Invoke-RestMethod -Method Put "$url/$($created.id)" -Headers $first -ContentType 'application/json' -Body (@{ recipientName = 'Nguyen An'; phone = '0987654321'; addressLine = 'So 12A duong Khai'; district = 'Dong Da'; city = 'Ha Noi'; isDefault = $true } | ConvertTo-Json)
    if (-not $updated.isDefault -or $updated.addressLine -ne 'So 12A duong Khai') { throw 'Address update failed' }
    Invoke-RestMethod -Method Delete "$url/$($createdOther.id)" -Headers $first | Out-Null
    $remaining = Invoke-RestMethod $url -Headers $first
    if (@($remaining.items).Count -ne 1 -or $remaining.items[0].id -ne $created.id) { throw 'Address delete failed' }

    $secondAddress = Invoke-RestMethod -Method Post $url -Headers $second -ContentType 'application/json' -Body $body
    $product = Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/products" -Headers $first -ContentType 'application/json' -Body (@{
        name = 'Notebook'; description = 'Address checkout integration item'; category = 'stationery'
        variants = @(@{ sku = "ADDR-$database"; name = 'Standard'; priceVnd = 25000; stock = 5 })
    } | ConvertTo-Json -Depth 5)
    Invoke-RestMethod -Method Post "$baseUrl/api/v1/admin/products/$($product.id)/publish" -Headers $first | Out-Null
    $catalog = Invoke-RestMethod "$baseUrl/api/v1/products/$($product.id)"
    $variantId = $catalog.variants[0].id
    $cart = Invoke-RestMethod -Method Post "$baseUrl/api/v1/carts" -Headers $first
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/carts/$($cart.id)/items/$variantId" -Headers $first -ContentType 'application/json' -Body '{"quantity":1}' | Out-Null
    $checkoutUrl = "$baseUrl/api/v1/carts/$($cart.id)/checkout"
    $checkoutHeaders = @{ Authorization = $first.Authorization; 'Idempotency-Key' = "addr-$database" }
    Assert-HttpStatus $checkoutUrl 'POST' $checkoutHeaders 400 '{}'
    Assert-HttpStatus $checkoutUrl 'POST' $checkoutHeaders 400 (@{ addressId = $created.id; paymentMethod = 'wire' } | ConvertTo-Json)
    Assert-HttpStatus $checkoutUrl 'POST' $checkoutHeaders 400 (@{ addressId = $created.id; paymentMethod = 'card'; cardNumber = '4111111111111111' } | ConvertTo-Json)
    Assert-HttpStatus $checkoutUrl 'POST' $checkoutHeaders 404 (@{ addressId = $secondAddress.id } | ConvertTo-Json)
    Assert-HttpStatus $checkoutUrl 'POST' $checkoutHeaders 400 (@{ addressId = $created.id; deliveryAddress = (ConvertFrom-Json $body) } | ConvertTo-Json -Depth 5)
    $checkoutBody = @{ addressId = $created.id; paymentMethod = 'cash_on_delivery' } | ConvertTo-Json
    $placed = Invoke-RestMethod -Method Post $checkoutUrl -Headers $checkoutHeaders -ContentType 'application/json' -Body $checkoutBody
    if (-not $placed.id -or $placed.status -ne 'pending_payment' -or $placed.paymentMethod -ne 'cash_on_delivery' -or $placed.paymentStatus -ne 'unconfirmed' -or $placed.expiresAt) { throw 'Checkout with saved address and COD failed' }
    $replayed = Invoke-RestMethod -Method Post $checkoutUrl -Headers $checkoutHeaders -ContentType 'application/json' -Body $checkoutBody
    if (-not $replayed.replayed -or $replayed.id -ne $placed.id) { throw 'Address checkout replay failed' }
    Assert-HttpStatus $checkoutUrl 'POST' $checkoutHeaders 409 (@{ addressId = $secondAddress.id } | ConvertTo-Json)
    Assert-HttpStatus $checkoutUrl 'POST' $checkoutHeaders 409 (@{ addressId = $created.id; paymentMethod = 'card' } | ConvertTo-Json)
    $orderUrl = "$baseUrl/api/v1/orders/$($placed.id)"
    $placedOrder = Invoke-RestMethod $orderUrl -Headers $first
    if ($placedOrder.deliveryAddress.addressLine -ne 'So 12A duong Khai' -or $placedOrder.paymentMethod -ne 'cash_on_delivery') { throw 'Saved address or payment snapshot missing' }

    $pipeName = (sqllocaldb info MSSQLLocalDB | Select-String 'Instance pipe name:' | ForEach-Object { $_.ToString().Split(':', 2)[1].Trim() })
    if (-not $pipeName -or $database -notmatch '^net108khai_addrtest_[a-f0-9]{12}$') { throw 'Temporary LocalDB was not verified' }
    $dropSecondAdmin = "DELETE ur FROM [commerce].[AspNetUserRoles] ur JOIN [commerce].[AspNetUsers] u ON u.Id=ur.UserId JOIN [commerce].[AspNetRoles] r ON r.Id=ur.RoleId WHERE u.Email=N'$($emails[1])' AND r.Name=N'Admin'"
    & sqlcmd -S $pipeName -d $database -E -b -Q $dropSecondAdmin | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Could not create customer-only test role' }
    $customerLogin = Invoke-RestMethod -Method Post "$baseUrl/api/v1/auth/login" -ContentType 'application/json' -Body (@{ email = $emails[1]; password = $password } | ConvertTo-Json)
    $customer = @{ Authorization = "Bearer $($customerLogin.accessToken)" }
    $statusUrl = "$baseUrl/api/v1/admin/orders/$($placed.id)/status"
    Assert-HttpStatus $statusUrl 'POST' @{} 401 '{"toStatus":"preparing"}'
    Assert-HttpStatus $statusUrl 'POST' $customer 403 '{"toStatus":"preparing"}'
    Assert-HttpStatus $statusUrl 'POST' $first 400 '{"toStatus":"unknown"}'
    Assert-HttpStatus $statusUrl 'POST' $first 409 '{"toStatus":"shipping"}'
    foreach ($milestone in @('preparing', 'shipping', 'delivered')) {
        $changed = Invoke-RestMethod -Method Post $statusUrl -Headers $first -ContentType 'application/json' -Body (@{ toStatus = $milestone } | ConvertTo-Json)
        if ($changed.status -ne $milestone -or $changed.paymentStatus -ne 'unconfirmed') { throw "Order milestone $milestone failed" }
    }
    Assert-HttpStatus $statusUrl 'POST' $first 409 '{"toStatus":"delivered"}'
    Assert-HttpStatus "$baseUrl/api/v1/orders/$($placed.id)/cancel" 'POST' $first 409
    $deliveredOrder = Invoke-RestMethod $orderUrl -Headers $first
    if ($deliveredOrder.timeline.Count -ne 4 -or -not $deliveredOrder.deliveredAt -or $deliveredOrder.paymentStatus -ne 'unconfirmed') { throw 'Order timeline or delivery timestamp invalid' }
    $adminOrder = Invoke-RestMethod "$baseUrl/api/v1/admin/orders/$($placed.id)" -Headers $first
    if ($adminOrder.timeline.Count -ne 4) { throw 'Admin order timeline missing' }
    Invoke-RestMethod -Method Put "$url/$($created.id)" -Headers $first -ContentType 'application/json' -Body $other | Out-Null
    $unchangedOrder = Invoke-RestMethod $orderUrl -Headers $first
    if ($unchangedOrder.deliveryAddress.addressLine -ne 'So 12A duong Khai') { throw 'Order address changed with address book' }
    Assert-HttpStatus $orderUrl 'GET' $second 404

    $secondCart = Invoke-RestMethod -Method Post "$baseUrl/api/v1/carts" -Headers $first
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/carts/$($secondCart.id)/items/$variantId" -Headers $first -ContentType 'application/json' -Body '{"quantity":1}' | Out-Null
    $inline = Invoke-RestMethod -Method Post "$baseUrl/api/v1/carts/$($secondCart.id)/checkout" -Headers @{ Authorization = $first.Authorization; 'Idempotency-Key' = "inline-$database" } -ContentType 'application/json' -Body (@{ deliveryAddress = (ConvertFrom-Json $body); paymentMethod = 'bank_transfer' } | ConvertTo-Json -Depth 5)
    $inlineOrder = Invoke-RestMethod "$baseUrl/api/v1/orders/$($inline.id)" -Headers $first
    if ($inlineOrder.deliveryAddress.addressLine -ne 'So 12 duong Khai' -or $inlineOrder.paymentMethod -ne 'bank_transfer' -or $inlineOrder.paymentStatus -ne 'unconfirmed' -or $inlineOrder.expiresAt) { throw 'Inline address or bank choice missing' }

    $cardCart = Invoke-RestMethod -Method Post "$baseUrl/api/v1/carts" -Headers $first
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/carts/$($cardCart.id)/items/$variantId" -Headers $first -ContentType 'application/json' -Body '{"quantity":1}' | Out-Null
    $card = Invoke-RestMethod -Method Post "$baseUrl/api/v1/carts/$($cardCart.id)/checkout" -Headers @{ Authorization = $first.Authorization; 'Idempotency-Key' = "card-$database" } -ContentType 'application/json' -Body (@{ addressId = $created.id; paymentMethod = 'card' } | ConvertTo-Json)
    if ($card.paymentMethod -ne 'card' -or $card.paymentStatus -ne 'unconfirmed') { throw 'Card choice incorrectly confirmed payment' }

    $legacyCart = Invoke-RestMethod -Method Post "$baseUrl/api/v1/carts" -Headers $first
    Invoke-RestMethod -Method Put "$baseUrl/api/v1/carts/$($legacyCart.id)/items/$variantId" -Headers $first -ContentType 'application/json' -Body '{"quantity":1}' | Out-Null
    $legacy = Invoke-RestMethod -Method Post "$baseUrl/api/v1/carts/$($legacyCart.id)/checkout" -Headers @{ Authorization = $first.Authorization; 'Idempotency-Key' = "legacy-$database" }
    if (-not $legacy.id -or -not $legacy.expiresAt) { throw 'Legacy checkout without a body failed' }
    $legacyStatusUrl = "$baseUrl/api/v1/admin/orders/$($legacy.id)/status"
    Invoke-RestMethod -Method Post $legacyStatusUrl -Headers $first -ContentType 'application/json' -Body '{"toStatus":"preparing"}' | Out-Null
    Assert-HttpStatus $legacyStatusUrl 'POST' $first 409 '{"toStatus":"shipping"}'

    Stop-Process -Id $apiProcess.Id -Force
    Wait-Process -Id $apiProcess.Id -ErrorAction SilentlyContinue
    $apiProcess = Start-Process -FilePath dotnet -ArgumentList @($dll, '--urls', $baseUrl) -WorkingDirectory $project -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath
    $ready = $false
    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        try { $ready = (Invoke-RestMethod "$baseUrl/health/ready").status -eq 'ready'; if ($ready) { break } }
        catch { Start-Sleep -Milliseconds 500 }
    }
    if (-not $ready) { throw 'Restarted API did not become ready' }
    $login = Invoke-RestMethod -Method Post "$baseUrl/api/v1/auth/login" -ContentType 'application/json' -Body (@{ email = $emails[0]; password = $password } | ConvertTo-Json)
    $persisted = Invoke-RestMethod $url -Headers @{ Authorization = "Bearer $($login.accessToken)" }
    if (@($persisted.items).Count -ne 1 -or $persisted.items[0].id -ne $created.id) { throw 'Address was lost after API restart' }
    $persistedOrder = Invoke-RestMethod $orderUrl -Headers @{ Authorization = "Bearer $($login.accessToken)" }
    if ($persistedOrder.paymentMethod -ne 'cash_on_delivery' -or $persistedOrder.paymentStatus -ne 'unconfirmed') { throw 'Payment choice changed after restart' }
    "PASS: address CRUD, checkout/payment choices, protected order milestones, idempotency and restart persistence on SQL Server LocalDB"
}
finally {
    if ($apiProcess -and -not $apiProcess.HasExited) { Stop-Process -Id $apiProcess.Id -Force }
    if ($database -match '^net108khai_addrtest_[a-f0-9]{12}$') {
        $pipeName = (sqllocaldb info MSSQLLocalDB | Select-String 'Instance pipe name:' | ForEach-Object { $_.ToString().Split(':', 2)[1].Trim() })
        if ($pipeName) { & sqlcmd -S $pipeName -E -Q "ALTER DATABASE [$database] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [$database]" | Out-Null }
    }
    Remove-Item -LiteralPath $stdoutPath, $stderrPath -ErrorAction SilentlyContinue
    Remove-Item Env:Bootstrap__AdminEmail, Env:Bootstrap__AdminPassword -ErrorAction SilentlyContinue
}
