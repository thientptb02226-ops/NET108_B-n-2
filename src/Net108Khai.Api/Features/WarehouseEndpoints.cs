using System.Security.Claims;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;

namespace Net108Khai.Api.Features;

public static class WarehouseEndpoints
{
    public static void MapWarehouseEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/v1/admin/wms")
            .RequireAuthorization(policy => policy.RequireRole("Admin", "InventoryManager"));
        group.MapGet("/sellers", ListSellers);
        group.MapGet("/warehouses", ListWarehouses);
        group.MapGet("/suppliers", ListSuppliers);
        group.MapGet("/grants", ListGrants).RequireAuthorization(policy => policy.RequireRole("Admin"));
        group.MapGet("/warehouses/{id:guid}/stock", ListStock);
        group.MapGet("/warehouses/{id:guid}/movements", ListMovements);
        group.MapPost("/sellers", CreateSeller).RequireAuthorization(policy => policy.RequireRole("Admin"));
        group.MapPost("/warehouses", CreateWarehouse).RequireAuthorization(policy => policy.RequireRole("Admin"));
        group.MapPost("/suppliers", CreateSupplier).RequireAuthorization(policy => policy.RequireRole("Admin"));
        group.MapPut("/suppliers/{id:guid}", UpdateSupplier).RequireAuthorization(policy => policy.RequireRole("Admin"));
        group.MapPost("/grants", GrantWarehouse).RequireAuthorization(policy => policy.RequireRole("Admin"));
        group.MapDelete("/grants/{warehouseId:guid}/{userId}", RevokeWarehouse).RequireAuthorization(policy => policy.RequireRole("Admin"));
        group.MapPost("/transfers", Transfer);
        group.MapPut("/transfers/{id:guid}", TransferOnce).RequireRateLimiting("account");
        group.MapGet("/transfers/{id:guid}", GetTransfer);
    }

    private static async Task<IResult> ListSellers(ClaimsPrincipal actor, CommerceDbContext db, CancellationToken ct)
    {
        var userId = actor.FindFirstValue(ClaimTypes.NameIdentifier);
        var query = db.Sellers.AsNoTracking().AsQueryable();
        if (!actor.IsInRole("Admin")) query = query.Where(x => db.WarehouseUserGrants.Any(g => g.Warehouse.SellerId == x.Id && g.UserId == userId));
        var items = await query.OrderBy(x => x.Name)
            .Select(x => new { x.Id, x.Name, x.IsActive,
                productCount = db.Products.Count(p => p.SellerId == x.Id),
                warehouseCount = db.Warehouses.Count(w => w.SellerId == x.Id) })
            .ToListAsync(ct);
        return Results.Ok(new { items });
    }

    private static async Task<IResult> ListWarehouses(Guid? sellerId, ClaimsPrincipal actor, CommerceDbContext db, CancellationToken ct)
    {
        var query = db.Warehouses.AsNoTracking().AsQueryable();
        if (!actor.IsInRole("Admin"))
        {
            var userId = actor.FindFirstValue(ClaimTypes.NameIdentifier);
            query = query.Where(x => db.WarehouseUserGrants.Any(g => g.WarehouseId == x.Id && g.UserId == userId));
        }
        if (sellerId is not null) query = query.Where(x => x.SellerId == sellerId);
        var items = await query.OrderBy(x => x.Seller.Name).ThenBy(x => x.Code)
            .Select(x => new { x.Id, x.SellerId, sellerName = x.Seller.Name, x.Code, x.Name, x.IsDefault,
                x.IsActive, totalStock = db.WarehouseStocks.Where(s => s.WarehouseId == x.Id)
                    .Select(s => (long?)s.Quantity).Sum() ?? 0,
                skuCount = db.WarehouseStocks.Count(s => s.WarehouseId == x.Id && s.Quantity > 0) })
            .ToListAsync(ct);
        return Results.Ok(new { items });
    }

    private static async Task<IResult> ListSuppliers(Guid? sellerId, ClaimsPrincipal actor, CommerceDbContext db, CancellationToken ct)
    {
        var query = db.WarehouseSuppliers.AsNoTracking().AsQueryable();
        if (!actor.IsInRole("Admin"))
        {
            var userId = actor.FindFirstValue(ClaimTypes.NameIdentifier);
            query = query.Where(x => db.WarehouseUserGrants.Any(g => g.Warehouse.SellerId == x.SellerId && g.UserId == userId));
        }
        if (sellerId is not null) query = query.Where(x => x.SellerId == sellerId);
        var items = await query.OrderBy(x => x.Seller.Name).ThenBy(x => x.Code)
            .Select(x => new { x.Id, x.SellerId, sellerName = x.Seller.Name, x.Code, x.Name,
                x.Phone, x.Email, x.IsActive, x.CreatedAt })
            .ToListAsync(ct);
        return Results.Ok(new { items });
    }

    private static async Task<IResult> ListStock(Guid id, ClaimsPrincipal actor, CommerceDbContext db, CancellationToken ct)
    {
        if (!await CanAccessWarehouse(db, actor, id, ct)) return Results.NotFound();
        var items = await db.WarehouseStocks.AsNoTracking().Where(x => x.WarehouseId == id && x.Quantity > 0)
            .OrderBy(x => x.Variant.Sku)
            .Select(x => new { x.VariantId, x.Variant.Sku, productName = x.Variant.Product.Name,
                variantName = x.Variant.Name, x.Quantity })
            .ToListAsync(ct);
        return Results.Ok(new { items });
    }

    private static async Task<IResult> ListMovements(Guid id, int? page, ClaimsPrincipal actor, CommerceDbContext db, CancellationToken ct)
    {
        if (page is < 1 or > 10000) return Results.BadRequest(new { error = "invalid_page" });
        if (!await CanAccessWarehouse(db, actor, id, ct)) return Results.NotFound();
        var p = page ?? 1;
        var query = db.WarehouseMovements.AsNoTracking().Where(x => x.WarehouseId == id);
        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(x => x.CreatedAt).ThenByDescending(x => x.Id)
            .Skip((p - 1) * 50).Take(50)
            .Select(x => new { x.Id, x.VariantId, x.Delta, x.Reason, x.OrderId, x.StockDocumentId, x.WarehouseTransferId, x.ActorUserId, x.CreatedAt })
            .ToListAsync(ct);
        return Results.Ok(new { items, total, page = p });
    }

    private static async Task<IResult> CreateSeller(CreateSellerRequest request, CommerceDbContext db, CancellationToken ct)
    {
        var name = request.Name?.Trim();
        if (string.IsNullOrWhiteSpace(name) || name.Length > 150)
            return Results.BadRequest(new { error = "invalid_seller" });
        var seller = new Seller { Name = name };
        var warehouse = new Warehouse { SellerId = seller.Id, Code = "DEF-" + seller.Id.ToString("N").ToUpperInvariant(),
            Name = "Kho mặc định", IsDefault = true };
        db.Sellers.Add(seller);
        db.Warehouses.Add(warehouse);
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException ex) when (ex.InnerException is SqlException { Number: 2601 or 2627 })
        { return Results.Conflict(new { error = "duplicate_seller" }); }
        return Results.Created($"/api/v1/admin/wms/sellers/{seller.Id}", new { seller.Id, seller.Name,
            defaultWarehouseId = warehouse.Id });
    }

    private static async Task<IResult> CreateWarehouse(CreateWarehouseRequest request, CommerceDbContext db, CancellationToken ct)
    {
        var code = request.Code?.Trim().ToUpperInvariant();
        var name = request.Name?.Trim();
        if (request.SellerId == Guid.Empty || string.IsNullOrWhiteSpace(code) || code.Length > 40 ||
            string.IsNullOrWhiteSpace(name) || name.Length > 150)
            return Results.BadRequest(new { error = "invalid_warehouse" });
        if (!await db.Sellers.AnyAsync(x => x.Id == request.SellerId && x.IsActive, ct)) return Results.NotFound();
        var warehouse = new Warehouse { SellerId = request.SellerId, Code = code, Name = name };
        db.Warehouses.Add(warehouse);
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException ex) when (ex.InnerException is SqlException { Number: 2601 or 2627 })
        { return Results.Conflict(new { error = "duplicate_warehouse_code" }); }
        return Results.Created($"/api/v1/admin/wms/warehouses/{warehouse.Id}", new { warehouse.Id,
            warehouse.SellerId, warehouse.Code, warehouse.Name });
    }

    private static async Task<IResult> CreateSupplier(SupplierRequest request, CommerceDbContext db, CancellationToken ct)
    {
        if (!ValidSupplier(request)) return Results.BadRequest(new { error = "invalid_supplier" });
        if (!await db.Sellers.AnyAsync(x => x.Id == request.SellerId && x.IsActive, ct)) return Results.NotFound();
        var supplier = new WarehouseSupplier { SellerId = request.SellerId,
            Code = request.Code.Trim().ToUpperInvariant(), Name = request.Name.Trim(),
            Phone = request.Phone?.Trim(), Email = request.Email?.Trim() };
        db.WarehouseSuppliers.Add(supplier);
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException ex) when (ex.InnerException is SqlException { Number: 2601 or 2627 })
        { return Results.Conflict(new { error = "duplicate_supplier_code" }); }
        return Results.Created($"/api/v1/admin/wms/suppliers/{supplier.Id}", new { supplier.Id });
    }

    private static async Task<IResult> UpdateSupplier(Guid id, SupplierRequest request, CommerceDbContext db, CancellationToken ct)
    {
        if (!ValidSupplier(request)) return Results.BadRequest(new { error = "invalid_supplier" });
        var supplier = await db.WarehouseSuppliers.SingleOrDefaultAsync(x => x.Id == id, ct);
        if (supplier is null) return Results.NotFound();
        if (supplier.SellerId != request.SellerId) return Results.BadRequest(new { error = "supplier_seller_immutable" });
        supplier.Code = request.Code.Trim().ToUpperInvariant();
        supplier.Name = request.Name.Trim();
        supplier.Phone = request.Phone?.Trim();
        supplier.Email = request.Email?.Trim();
        supplier.IsActive = request.IsActive;
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException ex) when (ex.InnerException is SqlException { Number: 2601 or 2627 })
        { return Results.Conflict(new { error = "duplicate_supplier_code" }); }
        return Results.Ok(new { supplier.Id, supplier.IsActive });
    }

    private static bool ValidSupplier(SupplierRequest request) =>
        request.SellerId != Guid.Empty && !string.IsNullOrWhiteSpace(request.Code) && request.Code.Trim().Length <= 40 &&
        !string.IsNullOrWhiteSpace(request.Name) && request.Name.Trim().Length <= 150 &&
        (string.IsNullOrWhiteSpace(request.Phone) || System.Text.RegularExpressions.Regex.IsMatch(request.Phone.Trim(), @"\A[0-9+() .-]{6,30}\z")) &&
        (string.IsNullOrWhiteSpace(request.Email) || (request.Email.Length <= 254 &&
            System.Net.Mail.MailAddress.TryCreate(request.Email.Trim(), out var address) && address.Address == request.Email.Trim()));

    internal static async Task<bool> CanAccessWarehouse(CommerceDbContext db, ClaimsPrincipal actor, Guid warehouseId, CancellationToken ct)
    {
        if (actor.IsInRole("Admin")) return await db.Warehouses.AnyAsync(x => x.Id == warehouseId, ct);
        var userId = actor.FindFirstValue(ClaimTypes.NameIdentifier);
        return userId is not null && await db.WarehouseUserGrants.AnyAsync(x => x.WarehouseId == warehouseId && x.UserId == userId, ct);
    }

    private static async Task<IResult> ListGrants(string? userId, CommerceDbContext db, CancellationToken ct)
    {
        if (userId?.Length > 128) return Results.BadRequest(new { error = "invalid_user" });
        var query = db.WarehouseUserGrants.AsNoTracking().AsQueryable();
        if (!string.IsNullOrWhiteSpace(userId)) query = query.Where(x => x.UserId == userId);
        var items = await query.OrderBy(x => x.Warehouse.Seller.Name).ThenBy(x => x.Warehouse.Code)
            .Select(x => new { x.WarehouseId, x.UserId, x.GrantedAt, x.GrantedByUserId,
                warehouseName = x.Warehouse.Name, sellerName = x.Warehouse.Seller.Name })
            .ToListAsync(ct);
        return Results.Ok(new { items });
    }

    private static async Task<IResult> GrantWarehouse(WarehouseGrantRequest request, ClaimsPrincipal actor,
        UserManager<CommerceUser> users, CommerceDbContext db, CancellationToken ct)
    {
        if (request.WarehouseId == Guid.Empty || string.IsNullOrWhiteSpace(request.UserId))
            return Results.BadRequest(new { error = "invalid_grant" });
        var user = await users.FindByIdAsync(request.UserId);
        if (user is null) return Results.NotFound();
        if (!user.EmailConfirmed || !await users.IsInRoleAsync(user, "InventoryManager"))
            return Results.BadRequest(new { error = "inventory_role_required" });
        if (!await db.Warehouses.AnyAsync(x => x.Id == request.WarehouseId && x.IsActive, ct)) return Results.NotFound();
        if (await db.WarehouseUserGrants.AnyAsync(x => x.WarehouseId == request.WarehouseId && x.UserId == request.UserId, ct))
            return Results.Conflict(new { error = "grant_exists" });
        var actorId = actor.FindFirstValue(ClaimTypes.NameIdentifier)!;
        db.WarehouseUserGrants.Add(new WarehouseUserGrant { WarehouseId = request.WarehouseId,
            UserId = request.UserId, GrantedByUserId = actorId });
        db.AdminAuditEvents.Add(new AdminAuditEvent { ActorUserId = actorId, TargetUserId = request.UserId,
            Action = "warehouse_granted", Detail = request.WarehouseId.ToString() });
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException ex) when (ex.InnerException is SqlException { Number: 2601 or 2627 })
        { return Results.Conflict(new { error = "grant_exists" }); }
        return Results.Created($"/api/v1/admin/wms/grants?userId={request.UserId}", new { request.WarehouseId, request.UserId });
    }

    private static async Task<IResult> RevokeWarehouse(Guid warehouseId, string userId, ClaimsPrincipal actor,
        CommerceDbContext db, CancellationToken ct)
    {
        var grant = await db.WarehouseUserGrants.SingleOrDefaultAsync(x => x.WarehouseId == warehouseId && x.UserId == userId, ct);
        if (grant is null) return Results.NotFound();
        db.WarehouseUserGrants.Remove(grant);
        db.AdminAuditEvents.Add(new AdminAuditEvent { ActorUserId = actor.FindFirstValue(ClaimTypes.NameIdentifier)!,
            TargetUserId = userId, Action = "warehouse_revoked", Detail = warehouseId.ToString() });
        await db.SaveChangesAsync(ct);
        return Results.NoContent();
    }

    private static Task<IResult> Transfer(TransferRequest request, ClaimsPrincipal actor,
        CommerceDbContext db, CancellationToken ct) => TransferOnce(Guid.NewGuid(), request, actor, db, ct);

    private static async Task<IResult> GetTransfer(Guid id, ClaimsPrincipal actor, CommerceDbContext db, CancellationToken ct)
    {
        var transfer = await db.WarehouseTransfers.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
        if (transfer is null || !await CanAccessWarehouse(db, actor, transfer.FromWarehouseId, ct) ||
            !await CanAccessWarehouse(db, actor, transfer.ToWarehouseId, ct)) return Results.NotFound();
        return Results.Ok(TransferView(transfer));
    }

    private static async Task<IResult> TransferOnce(Guid id, TransferRequest request, ClaimsPrincipal actor,
        CommerceDbContext db, CancellationToken ct)
    {
        if (id == Guid.Empty || request.VariantId == Guid.Empty || request.FromWarehouseId == Guid.Empty || request.ToWarehouseId == Guid.Empty ||
            request.FromWarehouseId == request.ToWarehouseId || request.Quantity is < 1 or > 100000 ||
            string.IsNullOrWhiteSpace(request.Reason) || request.Reason.Trim().Length > 190 || request.Reason.Any(char.IsControl))
            return Results.BadRequest(new { error = "invalid_transfer" });
        if (!actor.IsInRole("Admin") &&
            (!await CanAccessWarehouse(db, actor, request.FromWarehouseId, ct) ||
             !await CanAccessWarehouse(db, actor, request.ToWarehouseId, ct))) return Results.Forbid();
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        // The key-range lock serializes first submissions as well as retries of the same ID.
        var prior = (await db.WarehouseTransfers.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[WarehouseTransfers] WITH (UPDLOCK,HOLDLOCK,ROWLOCK) WHERE [Id]={id}")
            .ToListAsync(ct)).SingleOrDefault();
        var actorId = actor.FindFirstValue(ClaimTypes.NameIdentifier)!;
        if (prior is not null)
        {
            if (prior.ActorUserId != actorId) return Results.NotFound();
            return prior.VariantId == request.VariantId && prior.FromWarehouseId == request.FromWarehouseId &&
                prior.ToWarehouseId == request.ToWarehouseId && prior.Quantity == request.Quantity && prior.Reason == request.Reason.Trim()
                ? Results.Ok(TransferView(prior)) : Results.Conflict(new { error = "transfer_payload_conflict" });
        }
        var variant = (await db.Variants.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[ProductVariants] WITH (UPDLOCK, HOLDLOCK, ROWLOCK) WHERE [Id] = {request.VariantId}")
            .ToListAsync(ct)).SingleOrDefault();
        if (variant is null) return Results.NotFound();
        var sellerId = await db.Products.Where(x => x.Id == variant.ProductId).Select(x => x.SellerId).SingleAsync(ct);
        var warehouses = await db.Warehouses.AsNoTracking().Where(x =>
            (x.Id == request.FromWarehouseId || x.Id == request.ToWarehouseId) && x.IsActive && x.SellerId == sellerId)
            .ToListAsync(ct);
        if (warehouses.Count != 2) return Results.BadRequest(new { error = "warehouse_seller_mismatch" });
        var source = await db.WarehouseStocks.SingleOrDefaultAsync(x => x.WarehouseId == request.FromWarehouseId && x.VariantId == request.VariantId, ct);
        if (source is null || source.Quantity < request.Quantity)
            return Results.Conflict(new { error = "insufficient_warehouse_stock" });
        var target = await db.WarehouseStocks.SingleOrDefaultAsync(x => x.WarehouseId == request.ToWarehouseId && x.VariantId == request.VariantId, ct);
        if (target is null)
        {
            target = new WarehouseStock { WarehouseId = request.ToWarehouseId, VariantId = request.VariantId };
            db.WarehouseStocks.Add(target);
        }
        if ((long)target.Quantity + request.Quantity > int.MaxValue)
            return Results.Conflict(new { error = "warehouse_stock_overflow" });
        source.Quantity -= request.Quantity;
        target.Quantity += request.Quantity;
        var reason = "transfer: " + request.Reason.Trim();
        var transfer = new WarehouseTransfer { Id = id, VariantId = variant.Id,
            FromWarehouseId = request.FromWarehouseId, ToWarehouseId = request.ToWarehouseId,
            Quantity = request.Quantity, GlobalStock = variant.Stock, Reason = request.Reason.Trim(), ActorUserId = actorId };
        db.WarehouseTransfers.Add(transfer);
        db.WarehouseMovements.AddRange(
            new WarehouseMovement { WarehouseId = request.FromWarehouseId, VariantId = request.VariantId,
                Delta = -request.Quantity, Reason = reason, ActorUserId = actorId, WarehouseTransferId = id },
            new WarehouseMovement { WarehouseId = request.ToWarehouseId, VariantId = request.VariantId,
                Delta = request.Quantity, Reason = reason, ActorUserId = actorId, WarehouseTransferId = id });
        db.AdminAuditEvents.Add(new AdminAuditEvent { ActorUserId = actorId, TargetUserId = actorId,
            Action = "warehouse_transfer", Detail = id.ToString() });
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return Results.Ok(TransferView(transfer));
    }

    private static object TransferView(WarehouseTransfer transfer) => new
    {
        transfer.Id, transfer.VariantId, transfer.FromWarehouseId, transfer.ToWarehouseId,
        transfer.Quantity, transfer.Reason, transfer.GlobalStock, transfer.ActorUserId, transfer.CreatedAt
    };

    public sealed record CreateSellerRequest(string Name);
    public sealed record CreateWarehouseRequest(Guid SellerId, string Code, string Name);
    public sealed record SupplierRequest(Guid SellerId, string Code, string Name, string? Phone, string? Email, bool IsActive = true);
    public sealed record WarehouseGrantRequest(Guid WarehouseId, string UserId);
    public sealed record TransferRequest(Guid VariantId, Guid FromWarehouseId, Guid ToWarehouseId, int Quantity, string Reason);
}
