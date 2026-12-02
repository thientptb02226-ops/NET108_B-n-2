using System.Data;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;

namespace Net108Khai.Api.Features;

public static class InventoryReconciliationEndpoints
{
    public static void MapInventoryReconciliationEndpoints(this WebApplication app) =>
        app.MapGet("/api/v1/admin/inventory/reconciliation", Reconcile)
            .RequireAuthorization(policy => policy.RequireRole("Admin"))
            .RequireRateLimiting("account");

    private static async Task<IResult> Reconcile(Guid? sellerId, bool? mismatchesOnly, int? page,
        CommerceDbContext db, CancellationToken ct)
    {
        try { return await ReadReport(sellerId, mismatchesOnly, page, db, ct); }
        catch (SqlException ex) when (ex.Number is 1205 or -2)
        {
            return Results.Problem(statusCode: 503, title: "inventory_busy",
                detail: "Inventory is busy. Retry the reconciliation report.");
        }
    }

    private static async Task<IResult> ReadReport(Guid? sellerId, bool? mismatchesOnly, int? page,
        CommerceDbContext db, CancellationToken ct)
    {
        if (sellerId == Guid.Empty || page is < 1 or > 10000)
            return Results.Problem(statusCode: 400, title: "invalid_query");
        // Keep totals and warehouse detail on one consistent view while stock writers run.
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        var keys = db.WarehouseStocks.Select(x => new { x.VariantId, x.WarehouseId })
            .Union(db.WarehouseMovements.Select(x => new { x.VariantId, x.WarehouseId }));
        var warehouses = keys.Select(key => new
        {
            key.VariantId, key.WarehouseId,
            quantity = db.WarehouseStocks.Where(x => x.VariantId == key.VariantId && x.WarehouseId == key.WarehouseId)
                .Sum(x => (long?)x.Quantity) ?? 0,
            ledgerQuantity = db.WarehouseMovements.Where(x => x.VariantId == key.VariantId && x.WarehouseId == key.WarehouseId)
                .Sum(x => (long?)x.Delta) ?? 0
        });
        var variants = db.Variants.AsNoTracking().AsQueryable();
        if (sellerId.HasValue) variants = variants.Where(x => x.SellerId == sellerId.Value);
        var query = variants.Select(x => new
        {
            variantId = x.Id, x.SellerId, x.Sku, productName = x.Product.Name,
            stock = (long)x.Stock,
            warehouseQuantity = db.WarehouseStocks.Where(s => s.VariantId == x.Id).Sum(s => (long?)s.Quantity) ?? 0,
            ledgerQuantity = db.InventoryMovements.Where(m => m.VariantId == x.Id).Sum(m => (long?)m.Delta) ?? 0,
            warehouseMismatchCount = warehouses.Count(w => w.VariantId == x.Id && w.quantity != w.ledgerQuantity)
        });
        if (mismatchesOnly == true)
            query = query.Where(x => x.stock != x.warehouseQuantity || x.stock != x.ledgerQuantity || x.warehouseMismatchCount > 0);
        var total = await query.CountAsync(ct);
        var items = await query.OrderBy(x => x.SellerId).ThenBy(x => x.Sku).ThenBy(x => x.variantId)
            .Skip(((page ?? 1) - 1) * 50).Take(50).ToListAsync(ct);
        var ids = items.Select(x => x.variantId).ToArray();
        var warehouseItems = await warehouses.Where(x => ids.Contains(x.VariantId))
            .OrderBy(x => x.VariantId).ThenBy(x => x.WarehouseId).ToListAsync(ct);
        await transaction.CommitAsync(ct);
        return Results.Ok(new
        {
            items = items.Select(x => new
            {
                x.variantId, x.SellerId, x.Sku, x.productName, x.stock, x.warehouseQuantity, x.ledgerQuantity,
                matches = x.stock == x.warehouseQuantity && x.stock == x.ledgerQuantity && x.warehouseMismatchCount == 0,
                warehouses = warehouseItems.Where(w => w.VariantId == x.variantId)
                    .Select(w => new { w.WarehouseId, w.quantity, w.ledgerQuantity, matches = w.quantity == w.ledgerQuantity })
            }),
            total, page = page ?? 1, pageSize = 50, checkedAt = DateTimeOffset.UtcNow
        });
    }
}
