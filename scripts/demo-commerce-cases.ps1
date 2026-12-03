function Demo-Request([string]$path,[string]$method='GET',$body=$null,[hashtable]$headers=$auth,[int]$expected=200) {
    $options=@{Uri="$baseUrl/api/v1/$path";Method=$method;Headers=$headers;UseBasicParsing=$true}
    if ($null -ne $body) {$options.ContentType='application/json; charset=utf-8';$options.Body=$body|ConvertTo-Json -Depth 12}
    $result=$null
    try {$result=Invoke-WebRequest @options;$status=[int]$result.StatusCode}
    catch {if (-not $_.Exception.Response) {throw};$status=[int]$_.Exception.Response.StatusCode}
    if ($status -ne $expected) {throw "Expected $expected, got $status for $method $path"}
    if ($result -and $result.Content) {return $result.Content|ConvertFrom-Json}
}
$seller=Demo-Request 'admin/wms/sellers' 'POST' @{name='Demo merchant'} $auth 201
$body=@{name='Demo notebook';description='Demo product';category='stationery';sellerId=$seller.id;imageUrl='/assets/products/notebook.jpg';variants=@(@{sku='DEMO-CRUD';name='Standard';priceVnd=25000;stock=10})}
$product=Demo-Request 'admin/products/' 'POST' $body $auth 201
Demo-Request 'admin/products/' 'POST' $body $auth 409|Out-Null
$id=$product.id
$detail=Demo-Request "admin/products/$id"
$variant=$detail.variants[0].id
Demo-Request "admin/products/$id" 'PUT' @{name='Edited notebook';description='Updated';imageUrl='javascript:alert(1)'} $auth 400|Out-Null
Demo-Request "admin/products/$id" 'PUT' @{name='Edited notebook';description='Updated';imageUrl='/assets/products/updated.jpg'} $auth 204|Out-Null
Demo-Request "admin/variants/$variant" 'PUT' @{name='New edition';priceVnd=30000;isActive=$true} $supportAuth 403|Out-Null
Demo-Request "admin/variants/$variant" 'PUT' @{name='New edition';priceVnd=-1;isActive=$true} $auth 400|Out-Null
Demo-Request "admin/variants/$variant" 'PUT' @{name='New edition';priceVnd=30000;isActive=$true} $auth 204|Out-Null
Demo-Request "admin/products/$id/publish" 'POST' $null $auth 204|Out-Null
$found=Demo-Request 'products?q=DEMO-CRUD' 'GET' $null @{}
if ($found.total -ne 1 -or $found.items[0].name -ne 'Edited notebook' -or $found.items[0].variants[0].priceVnd -ne 30000 -or $found.items[0].imageUrl -ne '/assets/products/updated.jpg') {throw 'Catalog CRUD/search lost updated fields'}
$cart=Demo-Request 'carts' 'POST' $null $supportAuth 201
Demo-Request "carts/$($cart.id)/items/$variant" 'PUT' @{quantity=2} $supportAuth 204|Out-Null
Demo-Request "carts/$($cart.id)/items/$variant" 'PUT' @{quantity=0} $supportAuth 204|Out-Null
if (@((Demo-Request "carts/$($cart.id)" 'GET' $null $supportAuth).lines).Count -ne 0) {throw 'Cart delete failed'}
Demo-Request "carts/$($cart.id)/items/$variant" 'PUT' @{quantity=1} $supportAuth 204|Out-Null
$quote=Demo-Request 'checkout-quotes/' 'POST' @{cartId=$cart.id;deliveryAddress=@{recipientName='Demo Buyer';phone='0901234567';addressLine='12 Test Street';district='District 1';city='HCM'}} $supportAuth 201
$key=@{Authorization=$supportAuth.Authorization;'Idempotency-Key'='demo-stable-key'}
$checkout=@{quoteId=$quote.quoteId;version=1;paymentMethod='cash_on_delivery'}
$batch=Demo-Request 'checkout-batches/' 'POST' $checkout $key 201
$replay=Demo-Request 'checkout-batches/' 'POST' $checkout $key 200
if (-not $batch.orders[0].id -or $replay.batchId -ne $batch.batchId -or -not $replay.replayed) {throw 'Checkout did not create/replay real orders'}
$orderId=$batch.orders[0].id
Demo-Request "admin/products/$id" 'DELETE' $null $supportAuth 403|Out-Null
Demo-Request "admin/products/$id" 'DELETE' $null $auth 204|Out-Null
Demo-Request "products/$id" 'GET' $null @{} 404|Out-Null
Demo-Request "admin/products/$id" 'GET' $null $auth 404|Out-Null
Demo-Request "admin/products/$id/publish" 'POST' $null $auth 404|Out-Null
if ((Demo-Request 'admin/products/?q=DEMO-CRUD').total -ne 0) {throw 'Deleted product remained in admin catalog'}
$order=Demo-Request "orders/$orderId" 'GET' $null $supportAuth
if ($order.lines[0].unitPriceVnd -ne 30000 -or $order.lines[0].productName -ne 'Edited notebook') {throw 'Soft deletion damaged order history'}
Demo-Request "orders/$orderId/cancel" 'POST' $null $supportAuth 204|Out-Null
Action-Sql "IF NOT EXISTS(SELECT 1 FROM commerce.Products WHERE Id='$id' AND DeletedAt IS NOT NULL AND IsPublished=0) OR (SELECT Stock FROM commerce.ProductVariants WHERE Id='$variant')<>10 THROW 51260,'Soft delete or cancellation damaged stock/history',1"

Demo-Request 'admin/advertisements/' 'GET' $null @{} 401|Out-Null
Demo-Request 'admin/advertisements/' 'GET' $null $supportAuth 403|Out-Null
$ad=@{title='Demo sponsor';advertiserName='Renter fixture';contactInfo='private-renter@example.test';placement='left';imageUrl='/assets/ads/demo.jpg';targetUrl='/products';startsAt=[DateTimeOffset]::UtcNow.AddMinutes(-1).ToString('O');endsAt=[DateTimeOffset]::UtcNow.AddDays(1).ToString('O');feeVnd=500000;enabled=$true}
$left=Demo-Request 'admin/advertisements/' 'POST' $ad $auth 201
Demo-Request 'admin/advertisements/' 'POST' $ad $auth 409|Out-Null
$ad.placement='right'
$right=Demo-Request 'admin/advertisements/' 'POST' $ad $auth 201
$public=Demo-Request 'advertisements' 'GET' $null @{}
$json=$public|ConvertTo-Json -Depth 8
if ($public.items.Count -ne 2 -or $json -match 'contactInfo|advertiserName|feeVnd|private-renter') {throw 'Public advertisements leaked renter details or omitted a rail'}
if ((Demo-Request 'admin/advertisements/?q=Renter').total -ne 2) {throw 'Advertisement renter search failed'}
$ad.version=$right.version;$ad.title='Edited ad';$ad.enabled=$false
$updated=Demo-Request "admin/advertisements/$($right.id)" 'PUT' $ad
Demo-Request "admin/advertisements/$($right.id)" 'PUT' $ad $auth 409|Out-Null
if ($updated.version -ne 2 -or (Demo-Request 'advertisements' 'GET' $null @{}).items.Count -ne 1) {throw 'Advertisement update/disable/version failed'}
foreach ($unsafe in @('javascript:alert(1)','//evil.test','/\evil.test','/%2f%2fevil.test')) {
    $ad.targetUrl=$unsafe
    Demo-Request 'admin/advertisements/' 'POST' $ad $auth 400|Out-Null
}
$ad.targetUrl='/products';$ad.version=2;$ad.enabled=$true
$ad.startsAt=[DateTimeOffset]::UtcNow.AddDays(-2).ToString('O');$ad.endsAt=[DateTimeOffset]::UtcNow.AddDays(-1).ToString('O')
Demo-Request "admin/advertisements/$($right.id)" 'PUT' $ad|Out-Null
if ((Demo-Request 'advertisements' 'GET' $null @{}).items.Count -ne 1) {throw 'Expired advertisement leaked'}
$ad.startsAt=[DateTimeOffset]::UtcNow.AddDays(2).ToString('O');$ad.endsAt=[DateTimeOffset]::UtcNow.AddDays(3).ToString('O')
$future=Demo-Request 'admin/advertisements/' 'POST' $ad $auth 201
if ((Demo-Request 'advertisements' 'GET' $null @{}).items.Count -ne 1) {throw 'Future advertisement leaked'}
Demo-Request "admin/advertisements/$($left.id)" 'DELETE' $null $auth 204|Out-Null
if (@((Demo-Request 'advertisements' 'GET' $null @{}).items).Count -ne 0) {throw 'Deleted advertisement remained visible'}
Demo-Request "admin/advertisements/$($left.id)" 'GET' $null $auth 404|Out-Null
Action-Sql "IF (SELECT COUNT(*) FROM commerce.AdminAuditEvents WHERE Action='advertisement_created')<>3 OR (SELECT COUNT(*) FROM commerce.AdminAuditEvents WHERE Action='advertisement_updated')<>2 OR (SELECT COUNT(*) FROM commerce.AdminAuditEvents WHERE Action='advertisement_deleted')<>1 THROW 51261,'Advertisement operations were not audited exactly once',1"
Action-Sql "CREATE TRIGGER commerce.TR_DemoAdAuditFixture ON commerce.AdminAuditEvents AFTER INSERT AS BEGIN THROW 51263,'Private audit rollback fixture',1; END"
try {
    $ad.version=1;$ad.title='Must roll back'
    Demo-Request "admin/advertisements/$($future.id)" 'PUT' $ad $auth 500|Out-Null
    $unchanged=Demo-Request "admin/advertisements/$($future.id)"
    if ($unchanged.version -ne 1 -or $unchanged.title -eq 'Must roll back') {throw 'Audit failure partially updated an advertisement'}
} finally {Action-Sql 'DROP TRIGGER commerce.TR_DemoAdAuditFixture'}
$ad.placement='left';$ad.startsAt=[DateTimeOffset]::UtcNow.AddDays(4).ToString('O');$ad.endsAt=[DateTimeOffset]::UtcNow.AddDays(5).ToString('O')
$jobs=@()
try {
    for ($i=0;$i -lt 2;$i++) {
        $jobs+=Start-Job -ScriptBlock {
            param($url,$headers,$json)
            try {return [int](Invoke-WebRequest $url -Method Post -Headers $headers -ContentType 'application/json; charset=utf-8' -Body $json -UseBasicParsing).StatusCode}
            catch {if (-not $_.Exception.Response) {throw};return [int]$_.Exception.Response.StatusCode}
        } -ArgumentList "$baseUrl/api/v1/admin/advertisements/",$auth,($ad|ConvertTo-Json)
    }
    $statuses=@($jobs|Wait-Job|Receive-Job)|Sort-Object
    if (($statuses -join ',') -ne '201,409') {throw "Concurrent rental bookings were not serialized: $statuses"}
} finally {$jobs|Remove-Job -Force}
$down=& dotnet ef database update 20261203040721_KnowledgeLexicalIndex --project $project --configuration Release --no-build 2>&1
if ($LASTEXITCODE -eq 0 -or ($down -join "`n") -notmatch 'rental history exists') {throw 'Migration downgrade dropped rental/deletion history'}
'PASS: SQL catalog create/edit/variant price/search/delete, cart add/edit/remove, quote/order/replay/cancel/history, advertisement CRUD/search/left-right schedule/version/ACL/private data and unsafe URL rejection'
