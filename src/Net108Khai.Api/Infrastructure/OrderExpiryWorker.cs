using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;
using Net108Khai.Api.Features;

namespace Net108Khai.Api.Infrastructure;

public sealed class OrderExpiryWorker(IServiceScopeFactory scopes, ILogger<OrderExpiryWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(30));
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await ExpireBatchAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            catch (Exception ex) { logger.LogError(ex, "Failed to expire pending orders"); }
            try { if (!await timer.WaitForNextTickAsync(stoppingToken)) break; }
            catch (OperationCanceledException) { break; }
        }
    }

    private async Task ExpireBatchAsync(CancellationToken ct)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<CommerceDbContext>();
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var orders = await db.Orders.FromSqlRaw("""
            SELECT TOP (50) * FROM [commerce].[Orders] WITH (UPDLOCK, ROWLOCK)
            WHERE [Status] = 'pending_payment' AND [ExpiresAt] <= SYSDATETIMEOFFSET()
            ORDER BY [ExpiresAt]
            """).ToListAsync(ct);
        foreach (var order in orders)
        {
            await CommerceEndpoints.RestoreStock(db, order, ct);
            order.Status = OrderStatuses.Expired;
            foreach (var shipment in await db.Shipments.Where(x => x.OrderId == order.Id).ToListAsync(ct))
            {
                shipment.Status = OrderStatuses.Expired;
                shipment.UpdatedAt = DateTimeOffset.UtcNow;
            }
            db.OrderStatusEvents.Add(new OrderStatusEvent { OrderId = order.Id,
                FromStatus = OrderStatuses.PendingPayment, ToStatus = OrderStatuses.Expired });
            CommerceOutbox.Record(db, "order_expired", order.Id, new { orderId = order.Id });
        }
        var cutoff = DateTimeOffset.UtcNow.AddDays(-1);
        var removedTickets = await db.ExternalLoginTickets
            .Where(x => x.ExpiresAt < cutoff || (x.RedeemedAt != null && x.RedeemedAt < cutoff))
            .ExecuteDeleteAsync(ct);
        if (orders.Count == 0 && removedTickets == 0) return;
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        logger.LogInformation("Expired {Count} pending orders", orders.Count);
    }
}
