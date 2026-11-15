using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;

namespace Net108Khai.Api.Infrastructure;

public static class DatabaseDiagnostics
{
    public static async Task VerifyAsync(CommerceDbContext db, CancellationToken ct = default)
    {
        if (!db.Database.IsSqlServer())
            throw new InvalidOperationException("Commerce database must use SQL Server.");
        if (!await db.Database.CanConnectAsync(ct))
            throw new InvalidOperationException("Cannot connect to the Commerce database.");

        var applied = await db.Database.GetAppliedMigrationsAsync(ct);
        var pending = await db.Database.GetPendingMigrationsAsync(ct);
        if (!applied.Any() || pending.Any())
            throw new InvalidOperationException("Commerce migrations are missing or pending.");

        // Query representative tables so a stale migration history alone cannot pass.
        await db.Users.AnyAsync(ct);
        await db.Products.AnyAsync(ct);
        await db.Variants.AnyAsync(ct);
        await db.Carts.AnyAsync(ct);
        await db.Orders.AnyAsync(ct);
        Console.WriteLine($"PASS: SQL Server connection, {applied.Count()} applied migration(s), Identity/Catalog/Cart/Order tables readable.");
    }
}
