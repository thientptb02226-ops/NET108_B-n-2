using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;

namespace Net108Khai.Api.Features;

public static class NotificationEndpoints
{
    public static void MapNotificationEndpoints(this WebApplication app)
    {
        var mine = app.MapGroup("/api/v1/notifications").RequireAuthorization().RequireRateLimiting("account");
        mine.MapGet("/", ListMine);
        mine.MapPost("/{eventId:guid}/read", MarkRead);

        var admin = app.MapGroup("/api/v1/admin/outbox")
            .RequireAuthorization(policy => policy.RequireRole("Admin"));
        admin.MapGet("/dead-letters", ListDeadLetters);
        admin.MapPost("/{eventId:guid}/replay", Replay);
    }

    private static async Task<IResult> ListMine(int? limit, DateTimeOffset? before,
        ClaimsPrincipal principal, CommerceDbContext db, CancellationToken ct)
    {
        var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Results.Unauthorized();
        if (limit is < 1 or > 100) return Results.Problem(statusCode: 400, title: "invalid_limit");
        var query = db.CommerceNotifications.AsNoTracking().Where(x => x.UserId == userId);
        if (before is { } cutoff) query = query.Where(x => x.OccurredAt < cutoff);
        var items = await query.OrderByDescending(x => x.OccurredAt).ThenByDescending(x => x.EventId)
            .Take(limit ?? 30).Select(x => new
            {
                x.EventId, x.OrderId, x.Type, x.OccurredAt, x.ReadAt
            }).ToListAsync(ct);
        var unreadCount = await db.CommerceNotifications.CountAsync(x => x.UserId == userId && x.ReadAt == null, ct);
        return Results.Ok(new { items, unreadCount });
    }

    private static async Task<IResult> MarkRead(Guid eventId, ClaimsPrincipal principal,
        CommerceDbContext db, CancellationToken ct)
    {
        var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Results.Unauthorized();
        var item = await db.CommerceNotifications.SingleOrDefaultAsync(
            x => x.EventId == eventId && x.UserId == userId, ct);
        if (item is null) return Results.NotFound();
        if (item.ReadAt is null)
        {
            item.ReadAt = DateTimeOffset.UtcNow;
            await db.SaveChangesAsync(ct);
        }
        return Results.NoContent();
    }

    private static async Task<IResult> ListDeadLetters(int? limit, CommerceDbContext db, CancellationToken ct)
    {
        if (limit is < 1 or > 100) return Results.Problem(statusCode: 400, title: "invalid_limit");
        var items = await db.CommerceOutboxEvents.AsNoTracking()
            .Where(x => x.DeadLetteredAt != null)
            .OrderByDescending(x => x.DeadLetteredAt).Take(limit ?? 30)
            .Select(x => new { x.Id, x.Type, x.AggregateId, x.Attempts, x.LastError,
                x.OccurredAt, x.DeadLetteredAt }).ToListAsync(ct);
        return Results.Ok(new { items });
    }

    private static async Task<IResult> Replay(Guid eventId, ClaimsPrincipal principal,
        CommerceDbContext db, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var item = (await db.CommerceOutboxEvents.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[CommerceOutboxEvents] WITH (UPDLOCK, HOLDLOCK) WHERE [Id] = {eventId}")
            .ToListAsync(ct)).SingleOrDefault();
        if (item is null) return Results.NotFound();
        if (item.DispatchedAt is not null) return Results.Conflict(new { error = "already_dispatched" });
        if (item.DeadLetteredAt is null) return Results.Conflict(new { error = "not_dead_lettered" });
        item.Attempts = 0;
        item.LastError = null;
        item.NextAttemptAt = null;
        item.DeadLetteredAt = null;
        var actor = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (actor is not null)
            db.AdminAuditEvents.Add(new AdminAuditEvent
            {
                ActorUserId = actor, TargetUserId = actor,
                Action = "outbox_replay", Detail = eventId.ToString("D")
            });
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return Results.Accepted();
    }
}
