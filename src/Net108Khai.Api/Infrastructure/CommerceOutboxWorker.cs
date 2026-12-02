using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;

namespace Net108Khai.Api.Infrastructure;

public sealed class CommerceOutboxWorker(IServiceScopeFactory scopes, ILogger<CommerceOutboxWorker> logger)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(5));
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                for (var i = 0; i < 20 && await DispatchOneAsync(stoppingToken); i++) { }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            catch (Exception ex) { logger.LogError(ex, "Commerce outbox dispatch failed"); }
            try { if (!await timer.WaitForNextTickAsync(stoppingToken)) break; }
            catch (OperationCanceledException) { break; }
        }
    }

    private async Task<bool> DispatchOneAsync(CancellationToken ct)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<CommerceDbContext>();
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var item = (await db.CommerceOutboxEvents.FromSqlRaw("""
            SELECT TOP (1) * FROM [commerce].[CommerceOutboxEvents] WITH (UPDLOCK, READPAST, ROWLOCK)
            WHERE [DispatchedAt] IS NULL AND [DeadLetteredAt] IS NULL
              AND ([NextAttemptAt] IS NULL OR [NextAttemptAt] <= SYSDATETIMEOFFSET())
            ORDER BY [OccurredAt], [Id]
            """).ToListAsync(ct)).SingleOrDefault();
        if (item is null) return false;

        var target = await ResolveTargetAsync(db, item, ct);
        if (target is null)
        {
            item.Attempts++;
            item.LastError = KnownEvent(item.Type) ? "aggregate_missing" : "unsupported_event";
            if (item.Attempts >= 5) item.DeadLetteredAt = DateTimeOffset.UtcNow;
            else item.NextAttemptAt = DateTimeOffset.UtcNow.AddSeconds(Math.Min(300, 5 * (1 << item.Attempts)));
            logger.LogWarning("Outbox event {EventId} attempt {Attempt} failed: {Reason}",
                item.Id, item.Attempts, item.LastError);
        }
        else
        {
            if (!await db.CommerceNotifications.AnyAsync(x => x.EventId == item.Id, ct))
                db.CommerceNotifications.Add(new CommerceNotification
                {
                    EventId = item.Id, UserId = target.Value.UserId, OrderId = target.Value.OrderId,
                    Type = item.Type, OccurredAt = item.OccurredAt
                });
            item.DispatchedAt = DateTimeOffset.UtcNow;
            item.LastError = null;
            item.NextAttemptAt = null;
        }
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return true;
    }

    private static bool KnownEvent(string type) => type is
        "order_placed" or "order_status_changed" or "order_cancelled" or "order_expired" or
        "shipment_status_changed" or "return_requested" or "return_decided";

    private static async Task<(string UserId, Guid OrderId)?> ResolveTargetAsync(
        CommerceDbContext db, CommerceOutboxEvent item, CancellationToken ct)
    {
        Guid? orderId = item.Type switch
        {
            "order_placed" or "order_status_changed" or "order_cancelled" or "order_expired" => item.AggregateId,
            "shipment_status_changed" => await db.Shipments.AsNoTracking()
                .Where(x => x.Id == item.AggregateId).Select(x => (Guid?)x.OrderId).SingleOrDefaultAsync(ct),
            "return_requested" or "return_decided" => await db.ReturnCases.AsNoTracking()
                .Where(x => x.Id == item.AggregateId).Select(x => (Guid?)x.OrderId).SingleOrDefaultAsync(ct),
            _ => null
        };
        if (orderId is null) return null;
        var userId = await db.Orders.AsNoTracking().Where(x => x.Id == orderId.Value)
            .Select(x => x.UserId).SingleOrDefaultAsync(ct);
        return userId is null ? null : (userId, orderId.Value);
    }
}
