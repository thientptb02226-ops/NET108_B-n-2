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
            var lowStockCount = await db.Variants.CountAsync(x => x.Stock > 0 && x.Stock <= 5, ct);
            var outOfStockCount = await db.Variants.CountAsync(x => x.Stock == 0, ct);
            var warehouseLabelCount = await db.Products.Where(x => x.WarehouseName != null && x.WarehouseName != "")
                .Select(x => x.WarehouseName).Distinct().CountAsync(ct);
            var pendingOrderCount = await db.Orders.CountAsync(x => x.Status == OrderStatuses.PendingPayment, ct);
            var bookCount = await db.Products.CountAsync(x => x.Category == "books", ct);
            return Results.Ok(new { productCount, skuCount, lowStockCount, outOfStockCount,
                warehouseLabelCount, pendingOrderCount, bookCount });
        }).RequireAuthorization(policy => policy.RequireRole("Admin"));
    }
}
