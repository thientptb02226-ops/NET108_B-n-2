using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;

namespace Net108Khai.Api.Features;

public static class AdminOverviewEndpoints
{
    public static void MapAdminOverviewEndpoints(this WebApplication app)
    {
        app.MapGet("/api/v1/admin/overview", async (CommerceDbContext db, CancellationToken ct) =>
        {
            var productCount = await db.Products.CountAsync(ct);
            var skuCount = await db.Variants.CountAsync(ct);
            var categoryCount = await db.Products.Where(x => x.Category != null)
                .Select(x => x.Category).Distinct().CountAsync(ct);
            var categories = await db.Products.AsNoTracking().Where(x => x.Category != null)
                .GroupBy(x => x.Category).Select(g => new { category = g.Key, productCount = g.Count() })
                .OrderBy(x => x.category).ToListAsync(ct);
            var totalStock = await db.Variants.Select(x => (long?)x.Stock).SumAsync(ct) ?? 0;
            var lowStockCount = await db.Variants.CountAsync(x => x.Stock > 0 && x.Stock <= 5, ct);
            var outOfStockCount = await db.Variants.CountAsync(x => x.Stock == 0, ct);
            var warehouseLabelCount = await db.Products.Where(x => x.WarehouseName != null && x.WarehouseName != "")
                .Select(x => x.WarehouseName).Distinct().CountAsync(ct);
            var warehouseCount = await db.Warehouses.CountAsync(ct);
            var pendingOrderCount = await db.Orders.CountAsync(x => x.Status == OrderStatuses.PendingPayment, ct);
            var bookCount = await db.Products.CountAsync(x => x.Category == "books", ct);
            var lowStockItems = await db.Variants.AsNoTracking().OrderBy(x => x.Stock).ThenBy(x => x.Sku)
                .Take(5).Select(x => new { x.Id, x.Sku, productName = x.Product.Name,
                    x.Product.Category, variantName = x.Name, x.Stock }).ToListAsync(ct);
            var alertItems = await db.Variants.AsNoTracking().Where(x => x.Stock <= 5)
                .OrderBy(x => x.Stock).ThenBy(x => x.Sku).Take(10)
                .Select(x => new { x.Id, x.Sku, productName = x.Product.Name, x.Stock }).ToListAsync(ct);
            var from = new DateTimeOffset(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1, 0, 0, 0, TimeSpan.Zero).AddMonths(-5);
            var monthlyRows = await db.InventoryMovements.AsNoTracking().Where(x => x.CreatedAt >= from)
                .GroupBy(x => new { x.CreatedAt.Year, x.CreatedAt.Month })
                .Select(g => new { g.Key.Year, g.Key.Month,
                    inbound = g.Sum(x => x.Delta > 0 ? x.Delta : 0),
                    outbound = -g.Sum(x => x.Delta < 0 ? x.Delta : 0) })
                .ToListAsync(ct);
            var monthlyFlow = Enumerable.Range(0, 6).Select(offset =>
            {
                var month = from.AddMonths(offset);
                var row = monthlyRows.FirstOrDefault(x => x.Year == month.Year && x.Month == month.Month);
                return new { month = month.ToString("MM/yyyy"), inbound = row?.inbound ?? 0, outbound = row?.outbound ?? 0 };
            });
            var recentMovements = await db.InventoryMovements.AsNoTracking()
                .OrderByDescending(x => x.CreatedAt).ThenByDescending(x => x.Id).Take(8)
                .Select(x => new { x.Id, x.VariantId, sku = db.Variants.Where(v => v.Id == x.VariantId)
                    .Select(v => v.Sku).FirstOrDefault(), x.Delta, x.Reason, x.CreatedAt })
                .ToListAsync(ct);
            return Results.Ok(new { productCount, skuCount, categoryCount, categories, totalStock, lowStockCount,
                outOfStockCount, warehouseLabelCount, warehouseCount, pendingOrderCount, bookCount, lowStockItems,
                alertItems, monthlyFlow, recentMovements });
        }).RequireAuthorization(policy => policy.RequireRole("Admin"));
    }
}
