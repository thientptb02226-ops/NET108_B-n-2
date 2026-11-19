param([string]$BaseUrl = 'http://localhost:8080')

$ErrorActionPreference = 'Stop'
$adminToken = $env:NET108_ADMIN_TOKEN
$customerToken = $env:NET108_CUSTOMER_TOKEN
if (-not $adminToken -or -not $customerToken) {
    throw 'Set NET108_ADMIN_TOKEN and NET108_CUSTOMER_TOKEN in this terminal before running.'
}

function Assert-Status([string]$Url, [hashtable]$Headers, [int]$Expected) {
    try {
        $null = Invoke-RestMethod $Url -Headers $Headers
        $status = 200
    } catch {
        if (-not $_.Exception.Response) { throw }
        $status = [int]$_.Exception.Response.StatusCode
    }
    if ($status -ne $Expected) { throw "Expected HTTP $Expected, got $status from $Url" }
}

$admin = @{ Authorization = "Bearer $adminToken" }
$customer = @{ Authorization = "Bearer $customerToken" }
$routes = @('products', 'orders', 'inventory')
foreach ($route in $routes) {
    $url = "$BaseUrl/api/v1/admin/$route"
    Assert-Status $url @{} 401
    Assert-Status $url $customer 403
    $page = Invoke-RestMethod "$url?page=1&pageSize=2" -Headers $admin
    if ($page.page -ne 1 -or $page.pageSize -ne 2 -or $page.total -lt 0 -or @($page.items).Count -gt 2) {
        throw "Invalid pagination response from $url"
    }
    Assert-Status "$url?page=0" $admin 400
    Assert-Status "$url/$([guid]::NewGuid())" $admin 404
}

$drafts = Invoke-RestMethod "$BaseUrl/api/v1/admin/products?published=false" -Headers $admin
if (@($drafts.items | Where-Object isPublished).Count -gt 0) { throw 'Published product leaked into draft filter' }
Assert-Status "$BaseUrl/api/v1/admin/orders?status=unknown" $admin 400

$inventory = Invoke-RestMethod "$BaseUrl/api/v1/admin/inventory?page=1&pageSize=1" -Headers $admin
if (@($inventory.items).Count -gt 0) {
    $variantId = $inventory.items[0].id
    $movements = Invoke-RestMethod "$BaseUrl/api/v1/admin/inventory/$variantId/movements" -Headers $admin
    if ($movements.total -lt 0 -or $movements.page -ne 1) { throw 'Invalid movement response' }
}

"PASS: admin product/order/inventory reads, role denial, pagination, draft filter and validation"
