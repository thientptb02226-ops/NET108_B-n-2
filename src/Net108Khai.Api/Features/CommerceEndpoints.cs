using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;
using Net108Khai.Api.Infrastructure;

namespace Net108Khai.Api.Features;

public static class CommerceEndpoints
{
    public static void MapCommerceEndpoints(this WebApplication app)
    {
        var api = app.MapGroup("/api/v1");
        api.MapGet("/products", GetProducts);
        api.MapGet("/products/{id:guid}", GetProduct);
        var catalogAdmin = api.MapGroup("/admin/products").RequireAuthorization(policy => policy.RequireRole("Admin", "CatalogManager"));
        catalogAdmin.MapGet("/", ListAdminProducts);
        catalogAdmin.MapGet("/{id:guid}", GetAdminProduct);
        catalogAdmin.MapPost("/", CreateProduct);
        catalogAdmin.MapPut("/{id:guid}", UpdateProduct);
        catalogAdmin.MapDelete("/{id:guid}", DeleteProduct);
        catalogAdmin.MapPost("/{id:guid}/publish", PublishProduct);
        catalogAdmin.MapPost("/{id:guid}/unpublish", UnpublishProduct);
        api.MapPut("/admin/variants/{id:guid}", UpdateVariant)
            .RequireAuthorization(policy => policy.RequireRole("Admin", "CatalogManager"));
        api.MapPost("/admin/variants/{id:guid}/stock-adjustments", AdjustStock)
            .RequireAuthorization(policy => policy.RequireRole("Admin", "InventoryManager"));
        var inventoryAdmin = api.MapGroup("/admin/inventory").RequireAuthorization(policy => policy.RequireRole("Admin"));
        inventoryAdmin.MapGet("/", ListAdminInventory);
        inventoryAdmin.MapGet("/{id:guid}/movements", ListAdminInventoryMovements);
        var orderAdmin = api.MapGroup("/admin/orders").RequireAuthorization(policy => policy.RequireRole("Admin"));
        orderAdmin.MapGet("/", ListAdminOrders);
        orderAdmin.MapGet("/{id:guid}", GetAdminOrder);
        orderAdmin.MapPost("/{id:guid}/status", UpdateOrderStatus);

        var privateApi = api.MapGroup("").RequireAuthorization();
        privateApi.MapPost("/carts", CreateCart);
        privateApi.MapGet("/carts/{id:guid}", GetCart);
        privateApi.MapPut("/carts/{id:guid}/items/{variantId:guid}", SetCartItem);
        privateApi.MapPost("/carts/{id:guid}/checkout", Checkout);
        privateApi.MapGet("/orders", ListOrders);
        privateApi.MapGet("/orders/{id:guid}", GetOrder);
        privateApi.MapPost("/orders/{id:guid}/cancel", CancelOrder);
    }

    private static async Task<IResult> GetProducts(string? q, string? category, Guid? sellerId, int? page, int? pageSize, bool? buyableOnly, CommerceDbContext db, CancellationToken ct)
    {
        if (q?.Length > 100) return Error(400, "invalid_query", "Search text is too long.");
        if (category is not null && !ValidCategory(category)) return Error(400, "invalid_category", "Unknown product category.");
        if (page is < 1 or > 10000) return Error(400, "invalid_page", "Page must be between 1 and 10000.");
        var p = page ?? 1;
        var size = Math.Clamp(pageSize ?? 20, 1, 50);
        var query = CatalogVisibility.PublicProducts(db);
        if (category is not null) query = query.Where(x => x.Category == category);
        if (sellerId.HasValue) query = query.Where(x => x.SellerId == sellerId.Value);
        if (buyableOnly == true) query = query.Where(x => x.Variants.Any(v => v.IsActive && v.Stock > 0));
        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim();
            query = query.Where(x => EF.Functions.Like(x.Name, $"%{term}%") ||
                EF.Functions.Like(x.Description, $"%{term}%") ||
                x.Variants.Any(v => EF.Functions.Like(v.Sku, $"%{term}%")));
        }
        var total = await query.CountAsync(ct);
        var products = await query
            .OrderByDescending(x => x.Variants.Any(v => v.IsActive && v.Stock > 0))
            .ThenBy(x => x.Name)
            .ThenBy(x => x.Id)
            .Skip((p - 1) * size).Take(size).Include(x => x.Variants)
            .ThenInclude(x => x.Attributes).AsSplitQuery().ToListAsync(ct);
        var ids = products.Select(x => x.Id).ToArray();
        var readingSlugs = await db.ReadingSamples.AsNoTracking()
            .Where(x => ids.Contains(x.ProductId) && x.Status == "published")
            .ToDictionaryAsync(x => x.ProductId, x => x.Slug, ct);
        var available = (await InventoryLots.Available(db, products.SelectMany(x => x.Variants).Select(x => x.Id).ToArray(), ct))
            .GroupBy(x => x.VariantId).ToDictionary(x => x.Key, x => x.Sum(y => y.Quantity));
        return Results.Ok(new { items = products.Select(x => ToProductView(x, readingSlugs.GetValueOrDefault(x.Id), available)),
            page = p, pageSize = size, total });
    }

    private static async Task<IResult> GetProduct(Guid id, CommerceDbContext db, CancellationToken ct)
    {
        var product = await CatalogVisibility.PublicProducts(db).Include(x => x.Variants).ThenInclude(x => x.Attributes)
            .SingleOrDefaultAsync(x => x.Id == id, ct);
        if (product is null) return Results.NotFound();
        var readingSlug = await db.ReadingSamples.AsNoTracking()
            .Where(x => x.ProductId == id && x.Status == "published")
            .Select(x => x.Slug).SingleOrDefaultAsync(ct);
        var available = (await InventoryLots.Available(db, product.Variants.Select(x => x.Id).ToArray(), ct))
            .GroupBy(x => x.VariantId).ToDictionary(x => x.Key, x => x.Sum(y => y.Quantity));
        return Results.Ok(ToProductView(product, readingSlug, available));
    }

    private static object ToProductView(Product product, string? readingSampleSlug, Dictionary<Guid, int> available) => new
    {
        product.Id, product.Name, product.Description, currency = "VND",
        product.Category, product.ImageUrl, product.Model3dUrl, product.SellerId, product.SellerName, product.WarehouseName, product.IsDemo,
        isBook = product.Category == "books", readingSampleSlug,
        variants = product.Variants.Where(v => v.IsActive).OrderBy(v => v.Sku)
            .Select(v => new { v.Id, v.Sku, v.Name, v.PriceVnd, stock = Math.Min(v.Stock, available.GetValueOrDefault(v.Id)), v.TracksExpiry,
                attributes = v.Attributes.ToDictionary(a => a.Key, a => a.Value) })
    };

    private static async Task<IResult> ListAdminProducts(string? q, string? category, Guid? sellerId, bool? published, int? page, int? pageSize, CommerceDbContext db, CancellationToken ct)
    {
        if (q?.Length > 100) return Error(400, "invalid_query", "Search text is too long.");
        if (category is not null && !ValidCategory(category)) return Error(400, "invalid_category", "Unknown product category.");
        if (page is < 1 or > 10000 || pageSize is < 1 or > 50) return Error(400, "invalid_pagination", "Page must be 1..10000 and pageSize 1..50.");
        var p = page ?? 1;
        var size = pageSize ?? 20;
        var query = db.Products.AsNoTracking().Where(x => x.DeletedAt == null);
        if (category is not null) query = query.Where(x => x.Category == category);
        if (sellerId.HasValue) query = query.Where(x => x.SellerId == sellerId.Value);
        if (published.HasValue) query = query.Where(x => x.IsPublished == published.Value);
        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim();
            query = query.Where(x => EF.Functions.Like(x.Name, $"%{term}%") ||
                x.Variants.Any(v => EF.Functions.Like(v.Sku, $"%{term}%")));
        }
        var total = await query.CountAsync(ct);
        var products = await query.OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id)
            .Skip((p - 1) * size).Take(size).Include(x => x.Variants)
            .ThenInclude(x => x.Attributes).AsSplitQuery().ToListAsync(ct);
        return Results.Ok(new { items = products.Select(ToAdminProductView), page = p, pageSize = size, total });
    }

    private static async Task<IResult> GetAdminProduct(Guid id, CommerceDbContext db, CancellationToken ct)
    {
        var product = await db.Products.AsNoTracking().Include(x => x.Variants).ThenInclude(x => x.Attributes)
            .SingleOrDefaultAsync(x => x.Id == id && x.DeletedAt == null, ct);
        return product is null ? Results.NotFound() : Results.Ok(ToAdminProductView(product));
    }

    private static object ToAdminProductView(Product product) => new
    {
        product.Id, product.Name, product.Description, product.Category, product.ImageUrl, product.Model3dUrl,
        product.SellerId, product.SellerName, product.WarehouseName, product.IsDemo, product.IsPublished, product.CreatedAt,
        currency = "VND",
        variants = product.Variants.OrderBy(v => v.Sku)
            .Select(v => new { v.Id, v.Sku, v.Name, v.PriceVnd, v.Stock, v.IsActive, v.TracksExpiry,
                attributes = v.Attributes.ToDictionary(a => a.Key, a => a.Value) })
    };

    private static async Task<IResult> ListAdminOrders(string? status, int? page, int? pageSize, CommerceDbContext db, CancellationToken ct)
    {
        if (status is not null && status != OrderStatuses.PendingPayment && status != OrderStatuses.Preparing &&
            status != OrderStatuses.Shipping && status != OrderStatuses.Delivered &&
            status != OrderStatuses.Cancelled && status != OrderStatuses.Expired)
            return Error(400, "invalid_status", "Unknown order status.");
        if (page is < 1 or > 10000 || pageSize is < 1 or > 50) return Error(400, "invalid_pagination", "Page must be 1..10000 and pageSize 1..50.");
        var p = page ?? 1;
        var size = pageSize ?? 20;
        var query = db.Orders.AsNoTracking().AsQueryable();
        if (status is not null) query = query.Where(x => x.Status == status);
        var total = await query.CountAsync(ct);
        var orders = await query.OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id)
            .Skip((p - 1) * size).Take(size)
            .Select(x => new { x.Id, x.Status, x.PaymentMethod, x.TotalVnd, x.CreatedAt, x.ExpiresAt, itemCount = x.Items.Count })
            .ToListAsync(ct);
        return Results.Ok(new { items = orders, page = p, pageSize = size, total, currency = "VND" });
    }

    private static async Task<IResult> GetAdminOrder(Guid id, CommerceDbContext db, CancellationToken ct)
    {
        var order = await db.Orders.AsNoTracking().Include(x => x.Items).Include(x => x.StatusEvents)
            .SingleOrDefaultAsync(x => x.Id == id, ct);
        return order is null ? Results.NotFound() : Results.Ok(new
        {
            order.Id, order.Status, order.PaymentMethod, paymentStatus = "unconfirmed", order.TotalVnd, order.CreatedAt,
            subtotalVnd = order.Items.Sum(i => CommercePricing.LineTotal(i.UnitPriceVnd, i.Quantity)),
            shippingVnd = order.TotalVnd - order.Items.Sum(i => CommercePricing.LineTotal(i.UnitPriceVnd, i.Quantity)),
            order.ExpiresAt, order.DeliveredAt, currency = "VND",
            deliveryAddress = order.DeliveryRecipientName is null ? null : new
            {
                recipientName = order.DeliveryRecipientName, phone = order.DeliveryPhone,
                addressLine = order.DeliveryAddressLine, ward = order.DeliveryWard,
                district = order.DeliveryDistrict, city = order.DeliveryCity
            },
            timeline = OrderTimeline(order),
            lines = order.Items.Select(x => new { x.VariantId, x.ProductSnapshotId, x.Sku, x.ProductName, x.VariantName, x.UnitPriceVnd, x.Quantity })
        });
    }

    private static async Task<IResult> UpdateOrderStatus(Guid id, OrderStatusRequest request,
        ClaimsPrincipal user, CommerceDbContext db, CancellationToken ct)
    {
        var expected = request.ToStatus switch
        {
            OrderStatuses.Preparing => OrderStatuses.PendingPayment,
            OrderStatuses.Shipping => OrderStatuses.Preparing,
            OrderStatuses.Delivered => OrderStatuses.Shipping,
            _ => null
        };
        if (expected is null) return Error(400, "invalid_status", "Choose preparing, shipping or delivered.");
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var locked = await db.Orders.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[Orders] WITH (UPDLOCK, HOLDLOCK, ROWLOCK) WHERE [Id] = {id}").ToListAsync(ct);
        var order = locked.SingleOrDefault();
        if (order is null) return Results.NotFound();
        if (order.Status != expected || (expected == OrderStatuses.PendingPayment && order.ExpiresAt is { } expiresAt && expiresAt <= DateTimeOffset.UtcNow))
            return Error(409, "invalid_order_state", "Order cannot move to that milestone from its current state.");
        if (request.ToStatus == OrderStatuses.Shipping && order.DeliveryAddressLine is null)
            return Error(409, "missing_delivery_address", "This order has no delivery address.");
        var now = DateTimeOffset.UtcNow;
        var shipments = await db.Shipments.Where(x => x.OrderId == id).ToListAsync(ct);
        if (shipments.Any(x => x.Status != expected))
            return Error(409, "shipment_state_conflict", "Shipment milestones differ; update each shipment separately.");
        if (request.ToStatus == OrderStatuses.Preparing && !await InventoryReservations.Consume(db, order, UserId(user), ct))
            return Error(409, "reservation_unavailable", "The order reservation expired or its lots are unavailable.");
        foreach (var shipment in shipments)
        {
            ShipmentHistory.Transition(db, shipment, request.ToStatus, now,
                UserId(user), "order");
        }
        order.Status = request.ToStatus;
        if (request.ToStatus == OrderStatuses.Preparing) order.ExpiresAt = null;
        if (request.ToStatus == OrderStatuses.Delivered) order.DeliveredAt = now;
        db.OrderStatusEvents.Add(new OrderStatusEvent { OrderId = id, FromStatus = expected,
            ToStatus = request.ToStatus, ActorUserId = UserId(user), OccurredAt = now });
        CommerceOutbox.Record(db, "order_status_changed", id, new { orderId = id, status = request.ToStatus });
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Results.Ok(new { order.Id, order.Status, paymentStatus = "unconfirmed", order.DeliveredAt });
    }

    private static async Task<IResult> ListAdminInventory(string? q, int? page, int? pageSize, CommerceDbContext db, CancellationToken ct)
    {
        if (q?.Length > 100) return Error(400, "invalid_query", "Search text is too long.");
        if (page is < 1 or > 10000 || pageSize is < 1 or > 50) return Error(400, "invalid_pagination", "Page must be 1..10000 and pageSize 1..50.");
        var p = page ?? 1;
        var size = pageSize ?? 20;
        var query = db.Variants.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim();
            query = query.Where(x => EF.Functions.Like(x.Sku, $"%{term}%") || EF.Functions.Like(x.Product.Name, $"%{term}%"));
        }
        var total = await query.CountAsync(ct);
        var items = await query.OrderBy(x => x.Sku).ThenBy(x => x.Id)
            .Skip((p - 1) * size).Take(size)
            .Select(x => new { x.Id, x.Sku, variantName = x.Name, x.Stock, x.IsActive, x.ProductId,
                productName = x.Product.Name, x.Product.Category, x.Product.SellerId, x.Product.WarehouseName, x.Product.SellerName,
                x.Product.IsPublished })
            .ToListAsync(ct);
        return Results.Ok(new { items, page = p, pageSize = size, total });
    }

    private static async Task<IResult> ListAdminInventoryMovements(Guid id, int? page, int? pageSize, CommerceDbContext db, CancellationToken ct)
    {
        if (page is < 1 or > 10000 || pageSize is < 1 or > 50) return Error(400, "invalid_pagination", "Page must be 1..10000 and pageSize 1..50.");
        if (!await db.Variants.AnyAsync(x => x.Id == id, ct)) return Results.NotFound();
        var p = page ?? 1;
        var size = pageSize ?? 20;
        var query = db.InventoryMovements.AsNoTracking().Where(x => x.VariantId == id);
        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id)
            .Skip((p - 1) * size).Take(size)
            .Select(x => new { x.Id, x.VariantId, x.Delta, x.Reason, x.ActorUserId, x.OrderId, x.StockDocumentId, x.CreatedAt })
            .ToListAsync(ct);
        return Results.Ok(new { items, page = p, pageSize = size, total });
    }

    private static async Task<IResult> CreateProduct(CreateProductRequest request, CommerceDbContext db, CancellationToken ct)
    {
        if (!ValidProduct(request.Name, request.Description) || (request.Category is not null && !ValidCategory(request.Category)) || !ValidModelUrl(request.Model3dUrl) || (request.ImageUrl is { Length: > 0 } && !CommerceAssetUrl.ValidImage(request.ImageUrl)) || request.Variants is null || request.Variants.Count is < 1 or > 100 ||
            request.Variants.Any(v => string.IsNullOrWhiteSpace(v.Sku) || v.Sku.Length > 80 || string.IsNullOrWhiteSpace(v.Name) || v.Name.Length > 150 || v.PriceVnd is < 0 or > 1_000_000_000_000 || v.Stock < 0 || (v.TracksExpiry && v.Stock != 0) || !ValidAttributes(v.Attributes)))
            return Error(400, "invalid_product", "Product or variant data is invalid.");
        var defaultSeller = request.SellerId is { } chosenSeller
            ? await db.Sellers.AsNoTracking().SingleOrDefaultAsync(x => x.Id == chosenSeller && x.IsActive, ct)
            : await db.Sellers.AsNoTracking().SingleOrDefaultAsync(x => x.Name == "Net108Khai" && x.IsActive, ct);
        if (defaultSeller is null) return Error(400, "invalid_seller", "Choose an active seller.");
        var skus = request.Variants.Select(x => x.Sku.Trim().ToUpperInvariant()).ToArray();
        if (skus.Distinct(StringComparer.Ordinal).Count() != skus.Length ||
            await db.Variants.AnyAsync(x => x.SellerId == defaultSeller.Id && skus.Contains(x.Sku), ct))
            return Error(409, "sku_conflict", "SKU already exists for this seller.");
        var defaultWarehouse = await db.Warehouses.AsNoTracking().SingleOrDefaultAsync(x => x.SellerId == defaultSeller.Id && x.IsDefault && x.IsActive, ct);
        if (defaultWarehouse is null) return Error(400, "invalid_warehouse", "Seller has no active default warehouse.");
        var product = new Product { Name = request.Name.Trim(), Description = request.Description.Trim(), Category = request.Category,
            Model3dUrl = request.Model3dUrl, ImageUrl = string.IsNullOrEmpty(request.ImageUrl) ? null : request.ImageUrl, SellerId = defaultSeller.Id, SellerName = defaultSeller.Name,
            WarehouseName = defaultWarehouse.Name };
        product.Variants = request.Variants.Select(v => new ProductVariant
        {
            SellerId = defaultSeller.Id, Sku = v.Sku.Trim().ToUpperInvariant(), Name = v.Name.Trim(),
            PriceVnd = v.PriceVnd, Stock = v.Stock, TracksExpiry = v.TracksExpiry,
            Attributes = v.Attributes?.Select(a => new ProductVariantAttribute
            {
                Key = a.Key, Value = a.Value.Trim()
            }).ToList() ?? []
        }).ToList();
        db.Products.Add(product);
        foreach (var variant in product.Variants)
            db.WarehouseStocks.Add(new WarehouseStock { SellerId = variant.SellerId, WarehouseId = defaultWarehouse.Id, VariantId = variant.Id, Quantity = variant.Stock });
        foreach (var variant in product.Variants.Where(x => x.Stock > 0))
        {
            db.InventoryMovements.Add(new InventoryMovement { VariantId = variant.Id, Delta = variant.Stock, Reason = "initial_stock" });
            db.WarehouseMovements.Add(new WarehouseMovement { WarehouseId = defaultWarehouse.Id, VariantId = variant.Id,
                Delta = variant.Stock, Reason = "initial_stock" });
        }
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException ex) when (ex.InnerException is SqlException { Number: 2601 or 2627 })
        { return Error(409, "duplicate_sku", "A SKU already exists."); }
        return Results.Created($"/api/v1/admin/products/{product.Id}", new { product.Id, product.IsPublished });
    }

    internal static async Task<IResult> UpdateProduct(Guid id, UpdateProductRequest request, CommerceDbContext db, CancellationToken ct)
    {
        if (!ValidProduct(request.Name, request.Description) || (request.Category is not null && !ValidCategory(request.Category)) || !ValidModelUrl(request.Model3dUrl) || (request.ImageUrl is { Length: > 0 } && !CommerceAssetUrl.ValidImage(request.ImageUrl))) return Error(400, "invalid_product", "Product data is invalid.");
        var product = await db.Products.FindAsync([id], ct);
        if (product is null || product.DeletedAt is not null) return Results.NotFound();
        product.Name = request.Name.Trim();
        product.Description = request.Description.Trim();
        if (request.Category is not null) product.Category = request.Category;
        if (request.Model3dUrl is not null)
            product.Model3dUrl = request.Model3dUrl.Length == 0 ? null : request.Model3dUrl;
        if (request.ImageUrl is not null) product.ImageUrl = request.ImageUrl.Length == 0 ? null : request.ImageUrl;
        await db.SaveChangesAsync(ct);
        return Results.NoContent();
    }

    private static async Task<IResult> PublishProduct(Guid id, CommerceDbContext db, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var product = await db.Products.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[Products] WITH(UPDLOCK,HOLDLOCK) WHERE [Id]={id}")
            .Include(x => x.Variants).SingleOrDefaultAsync(ct);
        if (product is null || product.DeletedAt is not null) return Results.NotFound();
        if (!await db.Sellers.AnyAsync(x => x.Id == product.SellerId && x.IsActive, ct))
            return Error(409, "seller_inactive", "Seller is not active.");
        if (!product.Variants.Any(x => x.IsActive && x.PriceVnd > 0))
            return Error(409, "not_sellable", "A published product needs an active priced variant.");
        product.IsPublished = true;
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Results.NoContent();
    }

    private static async Task<IResult> UnpublishProduct(Guid id, CommerceDbContext db, CancellationToken ct)
    {
        var changed = await db.Products.Where(x => x.Id == id && x.DeletedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.IsPublished, false), ct);
        return changed == 0 ? Results.NotFound() : Results.NoContent();
    }

    private static async Task<IResult> DeleteProduct(Guid id, CommerceDbContext db, CancellationToken ct)
    {
        var changed = await db.Products.Where(x => x.Id == id && x.DeletedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.IsPublished, false)
                .SetProperty(x => x.DeletedAt, DateTimeOffset.UtcNow), ct);
        return changed == 0 ? Results.NotFound() : Results.NoContent();
    }

    private static async Task<IResult> UpdateVariant(Guid id, UpdateVariantRequest request, CommerceDbContext db, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Name) || request.Name.Length > 150 || request.PriceVnd is < 0 or > 1_000_000_000_000 ||
            (request.IsActive && request.PriceVnd == 0)) return Error(400, "invalid_variant", "An active variant needs a name and positive price.");
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var variant = await db.Variants.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[ProductVariants] WITH(UPDLOCK,HOLDLOCK) WHERE [Id]={id}").SingleOrDefaultAsync(ct);
        if (variant is null || !await db.Products.AnyAsync(x => x.Id == variant.ProductId && x.DeletedAt == null, ct)) return Results.NotFound();
        variant.Name = request.Name.Trim(); variant.PriceVnd = request.PriceVnd; variant.IsActive = request.IsActive;
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Results.NoContent();
    }

    private static async Task<IResult> AdjustStock(Guid id, StockAdjustmentRequest request, ClaimsPrincipal user, CommerceDbContext db, CancellationToken ct)
    {
        if (request.Delta is 0 or < -100000 or > 100000 || string.IsNullOrWhiteSpace(request.Reason) || request.Reason.Length > 200)
            return Error(400, "invalid_adjustment", "A nonzero delta and reason are required.");
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var locked = await db.Variants.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[ProductVariants] WITH (UPDLOCK, HOLDLOCK, ROWLOCK) WHERE [Id] = {id}").ToListAsync(ct);
        var variant = locked.SingleOrDefault();
        if (variant is null) return Results.NotFound();
        var sellerId = await db.Products.Where(x => x.Id == variant.ProductId).Select(x => x.SellerId).SingleAsync(ct);
        var warehouse = request.WarehouseId is { } selectedWarehouse
            ? await db.Warehouses.AsNoTracking().SingleOrDefaultAsync(x => x.Id == selectedWarehouse && x.SellerId == sellerId && x.IsActive, ct)
            : await db.Warehouses.AsNoTracking().SingleOrDefaultAsync(x => x.SellerId == sellerId && x.IsDefault && x.IsActive, ct);
        if (warehouse is null) return Error(400, "invalid_warehouse", "Choose an active warehouse owned by the product seller.");
        if (!await WarehouseEndpoints.CanAccessWarehouse(db, user, warehouse.Id, ct)) return Results.Forbid();
        if (variant.TracksExpiry) return Error(409, "lot_document_required", "Use a stock document with lot details for expiry-tracked stock.");
        var balance = await db.WarehouseStocks.SingleOrDefaultAsync(x => x.WarehouseId == warehouse.Id && x.VariantId == id, ct);
        if (balance is null)
        {
            balance = new WarehouseStock { SellerId = variant.SellerId, WarehouseId = warehouse.Id, VariantId = id, Quantity = 0 };
            db.WarehouseStocks.Add(balance);
        }
        var next = (long)variant.Stock + request.Delta;
        if (next is < 0 or > int.MaxValue) return Error(409, "invalid_stock", "Adjustment would make stock invalid.");
        var nextWarehouse = (long)balance.Quantity + request.Delta;
        if (nextWarehouse is < 0 or > int.MaxValue) return Error(409, "invalid_warehouse_stock", "Adjustment would make warehouse stock invalid.");
        if (nextWarehouse + balance.Reserved > int.MaxValue ||
            next + await InventoryReservations.TotalReserved(db, id, ct) > int.MaxValue)
            return Error(409, "invalid_stock", "Physical stock including reservations exceeds the supported limit.");
        variant.Stock = (int)next;
        balance.Quantity = (int)nextWarehouse;
        db.InventoryMovements.Add(new InventoryMovement { VariantId = id, Delta = request.Delta, Reason = request.Reason.Trim(), ActorUserId = UserId(user) });
        db.WarehouseMovements.Add(new WarehouseMovement { WarehouseId = warehouse.Id, VariantId = id,
            Delta = request.Delta, Reason = request.Reason.Trim(), ActorUserId = UserId(user) });
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Results.Ok(new { variant.Id, variant.Stock });
    }

    private static bool ValidProduct(string? name, string? description) =>
        !string.IsNullOrWhiteSpace(name) && name.Length <= 200 &&
        !string.IsNullOrWhiteSpace(description) && description.Length <= 4000;

    internal static bool ValidCategory(string category) =>
        category is "books" or "fashion" or "stationery" or "tools" or "gifts";

    private static bool ValidModelUrl(string? url) =>
        CommerceAssetUrl.ValidModel(url);

    private static async Task<IResult> CreateCart(ClaimsPrincipal user, CommerceDbContext db, CancellationToken ct)
    {
        var userId = UserId(user);
        if (userId is null) return Results.Unauthorized();
        var cart = new Cart { UserId = userId };
        db.Carts.Add(cart);
        await db.SaveChangesAsync(ct);
        return Results.Created($"/api/v1/carts/{cart.Id}", new { cart.Id });
    }

    private static async Task<IResult> GetCart(Guid id, ClaimsPrincipal user, CommerceDbContext db, CancellationToken ct)
    {
        var userId = UserId(user);
        if (userId is null) return Results.Unauthorized();
        var cart = await db.Carts.AsNoTracking().Include(x => x.Items).ThenInclude(x => x.Variant).ThenInclude(x => x.Product)
            .SingleOrDefaultAsync(x => x.Id == id && x.UserId == userId, ct);
        if (cart is null) return Results.NotFound();
        var available = (await InventoryLots.Available(db, cart.Items.Select(x => x.VariantId).ToArray(), ct))
            .GroupBy(x => x.VariantId).ToDictionary(x => x.Key, x => x.Sum(y => y.Quantity));
        var productIds = cart.Items.Select(x => x.Variant.ProductId).ToArray();
        var publicIds = (await CatalogVisibility.PublicProducts(db).Where(x => productIds.Contains(x.Id))
            .Select(x => x.Id).ToListAsync(ct)).ToHashSet();
        return Results.Ok(ToCartView(cart, available, publicIds));
    }

    private static object ToCartView(Cart cart, Dictionary<Guid, int> stock, HashSet<Guid> publicProductIds) => new
    {
        cart.Id, currency = "VND", provisional = true,
        lines = cart.Items.OrderBy(x => x.Variant.Sku).Select(x => new
        {
            x.VariantId, x.Variant.Sku, productName = x.Variant.Product.Name,
            variantName = x.Variant.Name, x.Variant.PriceVnd, x.Quantity,
            available = x.Variant.IsActive && publicProductIds.Contains(x.Variant.ProductId) &&
                Math.Min(x.Variant.Stock, stock.GetValueOrDefault(x.VariantId)) >= x.Quantity
        }),
        totalVnd = cart.Items.Sum(x => CommercePricing.LineTotal(x.Variant.PriceVnd, x.Quantity))
    };

    private static Task<IResult> SetCartItem(Guid id, Guid variantId, SetCartItemRequest request,
        ClaimsPrincipal user, CommerceDbContext db, CancellationToken ct) =>
        SetCartQuantity(id, variantId, request, user, db, ct);

    internal static async Task<IResult> SetCartQuantity(Guid id, Guid variantId, SetCartItemRequest request,
        ClaimsPrincipal user, CommerceDbContext db, CancellationToken ct, bool allowReduction = false)
    {
        var userId = UserId(user);
        if (userId is null) return Results.Unauthorized();
        if (request.Quantity is < 0 or > 99) return Error(400, "invalid_quantity", "Quantity must be between 0 and 99.");
        await using var tx = db.Database.CurrentTransaction is null ? await db.Database.BeginTransactionAsync(ct) : null;
        var cart = await LockCart(db, id, ct);
        if (cart is null || cart.UserId != userId) return Results.NotFound();
        var item = await db.CartItems.SingleOrDefaultAsync(x => x.CartId == id && x.VariantId == variantId, ct);
        if (request.Quantity == 0)
        {
            if (item is not null) db.CartItems.Remove(item);
        }
        else if (allowReduction && item is not null && request.Quantity <= item.Quantity)
            item.Quantity = request.Quantity;
        else
        {
            var validation = await ValidateCartVariant(variantId, request.Quantity, db, ct);
            if (validation.Error is not null) return validation.Error;
            if (item is null && await db.CartItems.CountAsync(x => x.CartId == id, ct) >= 100)
                return Error(409, "cart_full", "Cart cannot contain more than 100 variants.");
            if (item is null) db.CartItems.Add(new CartItem { CartId = id, VariantId = variantId, Quantity = request.Quantity });
            else item.Quantity = request.Quantity;
        }
        var now = DateTimeOffset.UtcNow;
        cart.UpdatedAt = now > cart.UpdatedAt ? now : cart.UpdatedAt.AddTicks(1);
        await db.SaveChangesAsync(ct);
        if (tx is not null) await tx.CommitAsync(ct);
        return Results.NoContent();
    }

    internal static async Task<(ProductVariant? Variant, IResult? Error)> ValidateCartVariant(Guid variantId,
        int quantity, CommerceDbContext db, CancellationToken ct)
    {
        var publicProducts = CatalogVisibility.PublicProducts(db);
        var variant = await db.Variants.AsNoTracking().Include(x => x.Product)
            .SingleOrDefaultAsync(x => x.Id == variantId && publicProducts.Any(p => p.Id == x.ProductId), ct);
        if (variant is null || !variant.IsActive || !variant.Product.IsPublished) return (null, Results.NotFound());
        if (variant.Stock < quantity) return (null, Error(409, "insufficient_stock", "Insufficient stock."));
        if (InventoryLots.Plan(await InventoryLots.Available(db, [variantId], ct), variantId, quantity) is null)
            return (null, Error(409, variant.TracksExpiry ? "insufficient_lot_stock" : "insufficient_stock", "Insufficient available warehouse stock."));
        return (variant, null);
    }

    private static async Task<IResult> Checkout(Guid id, HttpRequest http, ClaimsPrincipal user, CommerceDbContext db,
        CommercePricing pricing, CancellationToken ct)
    {
        var userId = UserId(user);
        if (userId is null) return Results.Unauthorized();
        var key = http.Headers["Idempotency-Key"].ToString();
        if (string.IsNullOrWhiteSpace(key) || key.Length > 100)
            return Error(400, "invalid_idempotency_key", "Idempotency-Key is required (1-100 characters).");
        CheckoutAddressRequest? request = null;
        if (http.ContentLength is > 0 || http.HasJsonContentType())
        {
            if (!http.HasJsonContentType()) return Error(415, "invalid_content_type", "Checkout body must be JSON.");
            try { request = await JsonSerializer.DeserializeAsync<CheckoutAddressRequest>(http.Body,
                new JsonSerializerOptions(JsonSerializerDefaults.Web) { UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow }, ct); }
            catch (JsonException) { return Error(400, "invalid_address", "Checkout body is invalid JSON."); }
            if (request is null) return Error(400, "invalid_address", "Checkout body is required.");
        }
        if (request?.AddressId is not null && request.DeliveryAddress is not null)
            return Error(400, "invalid_address", "Choose a saved address or enter a new one, not both.");
        if (request is not null && request.AddressId is null && request.DeliveryAddress is null)
            return Error(400, "invalid_address", "Choose a saved address or enter a new one.");
        if (request?.AddressId == Guid.Empty)
            return Error(400, "invalid_address", "Address ID is invalid.");
        if (request?.DeliveryAddress is { } entered && AddressEndpoints.Validate(entered) is { } error)
            return Error(400, "invalid_address", error);
        if (request?.PaymentMethod is { } method && method is not
            (PaymentMethods.BankTransfer or PaymentMethods.CashOnDelivery or PaymentMethods.Card))
            return Error(400, "invalid_payment_method", "Choose bank_transfer, cash_on_delivery or card.");
        var selectionKey = request?.AddressId is { } addressId ? $"saved:{addressId:D}"
            : request?.DeliveryAddress is { } delivery
                ? "inline:" + Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new
                {
                    recipientName = delivery.RecipientName!.Trim(), phone = AddressEndpoints.NormalizePhone(delivery.Phone!),
                    addressLine = delivery.AddressLine!.Trim(), ward = delivery.Ward?.Trim() ?? "",
                    district = delivery.District!.Trim(), city = delivery.City!.Trim()
                }))))
                : null;
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var cart = await LockCart(db, id, ct);
        if (cart is null || cart.UserId != userId) return Results.NotFound();
        var prior = await db.Orders.AsNoTracking().SingleOrDefaultAsync(x => x.UserId == userId && x.IdempotencyKey == key, ct);
        if (prior is not null)
        {
            if (prior.CartId != id || prior.AddressSelectionKey != selectionKey || prior.PaymentMethod != request?.PaymentMethod ||
                await db.CartItems.AnyAsync(x => x.CartId == id, ct))
                return Error(409, "idempotency_conflict", "Idempotency-Key was used with different checkout details.");
            return Results.Ok(new { prior.Id, prior.Status, prior.PaymentMethod, paymentStatus = "unconfirmed",
                prior.TotalVnd, prior.CreatedAt, prior.ExpiresAt, currency = "VND", replayed = true });
        }
        AddressRequest? addressSnapshot = request?.DeliveryAddress;
        if (request?.AddressId is { } selectedId)
        {
            var saved = await db.CustomerAddresses.AsNoTracking()
                .SingleOrDefaultAsync(x => x.Id == selectedId && x.UserId == userId, ct);
            if (saved is null) return Results.NotFound();
            addressSnapshot = new AddressRequest(saved.RecipientName, saved.Phone, saved.AddressLine,
                saved.Ward, saved.District, saved.City, saved.IsDefault);
        }
        var items = await db.CartItems.AsNoTracking().Where(x => x.CartId == id).OrderBy(x => x.VariantId).ToListAsync(ct);
        if (items.Count == 0) return Error(400, "empty_cart", "Cart is empty.");
        var sellerIds = await db.Variants.AsNoTracking().Where(x => items.Select(i => i.VariantId).Contains(x.Id))
            .Select(x => x.SellerId).Distinct().ToListAsync(ct);
        if (sellerIds.Count != 1)
            return Error(409, "multi_seller_checkout_requires_quote", "Create a checkout quote and batch for a cart with multiple sellers.");
        if (pricing.FlatParcelFeeVnd > 0)
            return Error(409, "quote_required", "Create and confirm a checkout quote to accept delivery fees.");
        var createdAt = DateTimeOffset.UtcNow;
        var order = new Order { UserId = userId, CartId = id, IdempotencyKey = key,
            SellerId = sellerIds[0],
            CreatedAt = createdAt, ExpiresAt = OrderHoldPolicy.Deadline(createdAt),
            AddressSelectionKey = selectionKey,
            PaymentMethod = request?.PaymentMethod };
        if (addressSnapshot is not null)
        {
            order.DeliveryRecipientName = addressSnapshot.RecipientName!.Trim();
            order.DeliveryPhone = AddressEndpoints.NormalizePhone(addressSnapshot.Phone!);
            order.DeliveryAddressLine = addressSnapshot.AddressLine!.Trim();
            order.DeliveryWard = string.IsNullOrWhiteSpace(addressSnapshot.Ward) ? null : addressSnapshot.Ward.Trim();
            order.DeliveryDistrict = addressSnapshot.District!.Trim();
            order.DeliveryCity = addressSnapshot.City!.Trim();
        }
        foreach (var item in items)
        {
            var locked = await db.Variants.FromSqlInterpolated(
                $"SELECT * FROM [commerce].[ProductVariants] WITH (UPDLOCK, HOLDLOCK, ROWLOCK) WHERE [Id] = {item.VariantId}").ToListAsync(ct);
            var variant = locked.SingleOrDefault();
            if (variant is null || !variant.IsActive || variant.Stock < item.Quantity)
                return Error(409, "insufficient_stock", "A cart item is unavailable or lacks stock.");
            var product = await CatalogVisibility.PublicProducts(db).SingleOrDefaultAsync(x => x.Id == variant.ProductId, ct);
            if (product is null) return Error(409, "unavailable_product", "A cart product or seller is unavailable.");
            var balances = await (from stock in db.WarehouseStocks
                join warehouse in db.Warehouses on stock.WarehouseId equals warehouse.Id
                where stock.VariantId == variant.Id && warehouse.SellerId == product.SellerId && warehouse.IsActive && stock.Quantity > 0
                orderby warehouse.IsDefault descending, warehouse.Code
                select stock).ToListAsync(ct);
            var available = await InventoryLots.Available(db, [variant.Id], ct);
            var plan = InventoryLots.Plan(available.Where(x => x.SellerId == product.SellerId), variant.Id, item.Quantity);
            if (plan is null) return Error(409, "warehouse_stock_mismatch", "Unexpired warehouse stock does not cover the requested quantity.");
            foreach (var allocation in plan)
            {
                var balance = balances.Single(x => x.WarehouseId == allocation.WarehouseId);
                var taken = allocation.Quantity;
                balance.Quantity -= taken;
                db.OrderStockAllocations.Add(new OrderStockAllocation { SellerId = variant.SellerId, OrderId = order.Id, VariantId = variant.Id,
                    WarehouseId = balance.WarehouseId, Quantity = taken });
                var movement = new WarehouseMovement { WarehouseId = balance.WarehouseId,
                    VariantId = variant.Id, Delta = -taken, Reason = "order_placed", OrderId = order.Id, ActorUserId = userId };
                db.WarehouseMovements.Add(movement);
                InventoryReservations.Hold(db, order, balance, taken, movement);
                if (variant.TracksExpiry && await InventoryLots.Take(db, variant.Id, balance.WarehouseId, taken, movement, ct, order.Id,
                        expectedLots: allocation.Lots) is null)
                    return Error(409, "insufficient_lot_stock", "Unexpired lot stock changed; retry checkout.");
            }
            variant.Stock -= item.Quantity;
            db.InventoryMovements.Add(new InventoryMovement { VariantId = variant.Id, Delta = -item.Quantity,
                Reason = "order_placed", OrderId = order.Id, ActorUserId = userId });
            var snapshotId = await PurchasedProducts.Capture(db, product, variant, ct);
            order.Items.Add(new OrderItem { VariantId = variant.Id, ProductSnapshotId = snapshotId, Sku = variant.Sku,
                ProductName = product.Name, VariantName = variant.Name,
                UnitPriceVnd = variant.PriceVnd, Quantity = item.Quantity });
            order.TotalVnd = checked(order.TotalVnd + CommercePricing.LineTotal(variant.PriceVnd, item.Quantity));
        }
        ShipmentEndpoints.CreateForOrder(db, order);
        db.Orders.Add(order);
        CommerceOutbox.Record(db, "order_placed", order.Id, new
        {
            orderId = order.Id, order.SellerId, order.TotalVnd, order.PaymentMethod
        });
        db.CartItems.RemoveRange(await db.CartItems.Where(x => x.CartId == id).ToListAsync(ct));
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException ex) when (ex.InnerException is SqlException { Number: 2601 or 2627 })
        { return Error(409, "checkout_conflict", "Checkout conflicted with another request. Retry with the same key."); }
        await tx.CommitAsync(ct);
        return Results.Created($"/api/v1/orders/{order.Id}", new { order.Id, order.Status,
            order.PaymentMethod, paymentStatus = "unconfirmed",
            order.TotalVnd, order.CreatedAt, order.ExpiresAt, currency = "VND", replayed = false });
    }

    private static async Task<IResult> ListOrders(ClaimsPrincipal user, CommerceDbContext db, CancellationToken ct)
    {
        var userId = UserId(user);
        if (userId is null) return Results.Unauthorized();
        var orders = await db.Orders.AsNoTracking().Where(x => x.UserId == userId)
            .OrderByDescending(x => x.CreatedAt).Take(50)
            .Select(x => new { x.Id, x.Status, x.PaymentMethod, x.TotalVnd, x.CreatedAt, x.ExpiresAt }).ToListAsync(ct);
        return Results.Ok(new { items = orders, currency = "VND" });
    }

    private static async Task<IResult> GetOrder(Guid id, ClaimsPrincipal user, CommerceDbContext db, CancellationToken ct)
    {
        var userId = UserId(user);
        if (userId is null) return Results.Unauthorized();
        var order = await db.Orders.AsNoTracking().Include(x => x.Items).Include(x => x.StatusEvents)
            .SingleOrDefaultAsync(x => x.Id == id && x.UserId == userId, ct);
        return order is null ? Results.NotFound() : Results.Ok(new
        {
            order.Id, order.Status, order.PaymentMethod, paymentStatus = "unconfirmed", order.TotalVnd,
            subtotalVnd = order.Items.Sum(i => CommercePricing.LineTotal(i.UnitPriceVnd, i.Quantity)),
            shippingVnd = order.TotalVnd - order.Items.Sum(i => CommercePricing.LineTotal(i.UnitPriceVnd, i.Quantity)),
            order.CreatedAt, order.ExpiresAt, order.DeliveredAt, currency = "VND",
            timeline = OrderTimeline(order),
            deliveryAddress = order.DeliveryRecipientName is null ? null : new
            {
                recipientName = order.DeliveryRecipientName, phone = order.DeliveryPhone,
                addressLine = order.DeliveryAddressLine, ward = order.DeliveryWard,
                district = order.DeliveryDistrict, city = order.DeliveryCity
            },
            lines = order.Items.Select(x => new { x.VariantId, x.ProductSnapshotId, x.Sku, x.ProductName, x.VariantName, x.UnitPriceVnd, x.Quantity })
        });
    }

    private static async Task<IResult> CancelOrder(Guid id, ClaimsPrincipal user, CommerceDbContext db, CancellationToken ct)
    {
        var userId = UserId(user);
        if (userId is null) return Results.Unauthorized();
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var locked = await db.Orders.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[Orders] WITH (UPDLOCK, HOLDLOCK, ROWLOCK) WHERE [Id] = {id}").ToListAsync(ct);
        var order = locked.SingleOrDefault();
        if (order is null || order.UserId != userId) return Results.NotFound();
        if (order.Status != OrderStatuses.PendingPayment)
            return Error(409, "invalid_order_state", "Only pending orders can be cancelled.");
        await RestoreStock(db, order, ct, userId);
        order.Status = OrderStatuses.Cancelled;
        foreach (var shipment in await db.Shipments.Where(x => x.OrderId == id).ToListAsync(ct))
        {
            ShipmentHistory.Transition(db, shipment, OrderStatuses.Cancelled,
                DateTimeOffset.UtcNow, userId, "cancelled");
        }
        db.OrderStatusEvents.Add(new OrderStatusEvent { OrderId = id, FromStatus = OrderStatuses.PendingPayment,
            ToStatus = OrderStatuses.Cancelled, ActorUserId = userId });
        CommerceOutbox.Record(db, "order_cancelled", id, new { orderId = id });
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Results.NoContent();
    }

    internal static async Task RestoreStock(CommerceDbContext db, Order order, CancellationToken ct, string? actorUserId = null,
        string reservationState = "released")
    {
        if (reservationState is not ("released" or "expired")) throw new ArgumentException("Invalid reservation terminal state");
        var reservations = await db.StockReservations.Where(x => x.OrderId == order.Id).ToListAsync(ct);
        var lines = await db.OrderItems.Where(x => x.OrderId == order.Id).OrderBy(x => x.VariantId).ToListAsync(ct);
        foreach (var line in lines)
        {
            // Checkout and warehouse writes lock the variant before warehouse balances.
            var variant = (await db.Variants.FromSqlInterpolated(
                $"SELECT * FROM [commerce].[ProductVariants] WITH (UPDLOCK, HOLDLOCK, ROWLOCK) WHERE [Id] = {line.VariantId}")
                .ToListAsync(ct)).Single();
            var allocations = await db.OrderStockAllocations.Where(x => x.OrderId == order.Id && x.VariantId == line.VariantId)
                .ToListAsync(ct);
            if (allocations.Count == 0)
            {
                // Orders created before warehouse allocation was introduced return to the seller's default warehouse.
                var sellerId = await db.Variants.Where(x => x.Id == line.VariantId)
                    .Select(x => x.Product.SellerId).SingleAsync(ct);
                var warehouseId = await db.Warehouses.Where(x => x.SellerId == sellerId && x.IsDefault)
                    .Select(x => x.Id).SingleAsync(ct);
                allocations.Add(new OrderStockAllocation { SellerId = variant.SellerId, OrderId = order.Id, VariantId = line.VariantId,
                    WarehouseId = warehouseId, Quantity = line.Quantity });
                db.OrderStockAllocations.Add(allocations[0]);
            }
            foreach (var allocation in allocations)
            {
                var reservation = reservations.SingleOrDefault(x => x.WarehouseId == allocation.WarehouseId && x.VariantId == line.VariantId);
                if (reservation is null || reservation.State != "active" || reservation.Quantity != allocation.Quantity)
                    throw new InvalidOperationException("Order reservation mismatch");
                var balance = await db.WarehouseStocks.SingleAsync(x => x.WarehouseId == allocation.WarehouseId && x.VariantId == line.VariantId, ct);
                if (balance.Reserved < allocation.Quantity) throw new InvalidOperationException("Reservation balance mismatch");
                balance.Quantity = checked(balance.Quantity + allocation.Quantity);
                balance.Reserved -= allocation.Quantity;
                reservation.State = reservationState; reservation.ClosedAt = DateTimeOffset.UtcNow;
                var movement = new WarehouseMovement { WarehouseId = allocation.WarehouseId,
                    VariantId = line.VariantId, Delta = allocation.Quantity, Reason = "order_released",
                    ReservedDelta = -allocation.Quantity, OrderId = order.Id, ActorUserId = actorUserId };
                db.WarehouseMovements.Add(movement);
                if (variant.TracksExpiry) await InventoryLots.Restore(db, order.Id, line.VariantId,
                    allocation.WarehouseId, allocation.Quantity, movement, ct);
            }
            variant.Stock = checked(variant.Stock + line.Quantity);
            db.InventoryMovements.Add(new InventoryMovement { VariantId = line.VariantId, Delta = line.Quantity,
                Reason = "order_released", OrderId = order.Id, ActorUserId = actorUserId });
        }
    }

    internal static async Task<Cart?> LockCart(CommerceDbContext db, Guid id, CancellationToken ct)
    {
        var rows = await db.Carts.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[Carts] WITH (UPDLOCK, HOLDLOCK, ROWLOCK) WHERE [Id] = {id}").ToListAsync(ct);
        return rows.SingleOrDefault();
    }

    private static string? UserId(ClaimsPrincipal user) => user.FindFirstValue(ClaimTypes.NameIdentifier);
    private static bool ValidAttributes(Dictionary<string, string>? attributes) => attributes is null ||
        attributes.Count <= 20 && attributes.All(a =>
            a.Key.Length <= 40 && Regex.IsMatch(a.Key, @"\A[a-z][a-z0-9_]*\z") &&
            a.Value is not null && !string.IsNullOrWhiteSpace(a.Value) && a.Value.Length <= 120 &&
            !a.Value.Any(char.IsControl));
    private static object[] OrderTimeline(Order order) =>
        (new[] { new { status = OrderStatuses.PendingPayment, occurredAt = order.CreatedAt } }
            .Concat(order.StatusEvents.OrderBy(x => x.OccurredAt).ThenBy(x => x.Id)
                .Select(x => new { status = x.ToStatus, occurredAt = x.OccurredAt })))
            .Cast<object>().ToArray();
    private static IResult Error(int status, string code, string detail) =>
        Results.Problem(statusCode: status, title: code, detail: detail);
}

public sealed record CreateVariantRequest(string Sku, string Name, long PriceVnd, int Stock, Dictionary<string, string>? Attributes = null, bool TracksExpiry = false);
public sealed record CreateProductRequest(string Name, string Description, List<CreateVariantRequest> Variants, string? Category = null, string? Model3dUrl = null, Guid? SellerId = null, string? ImageUrl = null);
public sealed record UpdateProductRequest(string Name, string Description, string? Category = null, string? Model3dUrl = null, string? ImageUrl = null);
public sealed record UpdateVariantRequest(string Name, long PriceVnd, bool IsActive);
public sealed record SetCartItemRequest(int Quantity);
public sealed record StockAdjustmentRequest(int Delta, string Reason, Guid? WarehouseId = null);
public sealed record CheckoutAddressRequest(Guid? AddressId, AddressRequest? DeliveryAddress, string? PaymentMethod);
public sealed record OrderStatusRequest(string ToStatus);
