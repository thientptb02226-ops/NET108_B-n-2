using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;
using Net108Khai.Api.Infrastructure;

namespace Net108Khai.Api.Features;

public static class AdvertisementEndpoints
{
    public static void MapAdvertisementEndpoints(this WebApplication app)
    {
        app.MapGet("/api/v1/advertisements", PublicList);
        var admin = app.MapGroup("/api/v1/admin/advertisements")
            .RequireAuthorization(p => p.RequireRole("Admin")).RequireRateLimiting("account");
        admin.MapGet("/", AdminList);
        admin.MapGet("/{id:guid}", Get);
        admin.MapPost("/", Create);
        admin.MapPut("/{id:guid}", Update);
        admin.MapDelete("/{id:guid}", Delete);
    }

    private static async Task<IResult> PublicList(CommerceDbContext db, CancellationToken ct)
    {
        var now = DateTimeOffset.UtcNow;
        var items = await db.Advertisements.AsNoTracking().Where(x => x.DeletedAt == null && x.Enabled && x.StartsAt <= now && x.EndsAt > now)
            .OrderBy(x => x.Placement).ThenBy(x => x.Id)
            .Select(x => new { x.Id, x.Title, x.Placement, x.ImageUrl, x.TargetUrl, x.StartsAt, x.EndsAt }).ToListAsync(ct);
        return Results.Ok(new { items });
    }

    private static async Task<IResult> AdminList(string? q, int? page, int? pageSize, CommerceDbContext db, CancellationToken ct)
    {
        if (q?.Length > 100 || page is < 1 or > 10000 || pageSize is < 1 or > 50)
            return Error(400, "invalid_query", "Use at most 100 characters, page 1..10000 and pageSize 1..50.");
        var query = db.Advertisements.AsNoTracking().Where(x => x.DeletedAt == null);
        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim();
            query = query.Where(x => x.Title.Contains(term) || x.AdvertiserName.Contains(term));
        }
        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(x => x.StartsAt).ThenBy(x => x.Id)
            .Skip(((page ?? 1) - 1) * (pageSize ?? 20)).Take(pageSize ?? 20).ToListAsync(ct);
        return Results.Ok(new { items, total, page = page ?? 1, pageSize = pageSize ?? 20 });
    }

    private static async Task<IResult> Get(Guid id, CommerceDbContext db, CancellationToken ct)
    {
        var item = await db.Advertisements.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id && x.DeletedAt == null, ct);
        return item is null ? Results.NotFound() : Results.Ok(item);
    }

    private static async Task<IResult> Create(AdvertisementRequest request, ClaimsPrincipal user, CommerceDbContext db, CancellationToken ct)
    {
        if (!Valid(request)) return Error(400, "invalid_advertisement", "Title, renter, contact, safe URLs, placement, dates and nonnegative fee are required.");
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        if (await Overlaps(Guid.Empty, request, db, ct)) return Conflict();
        var item = new Advertisement { Title = "", AdvertiserName = "", ContactInfo = "", Placement = "", ImageUrl = "", TargetUrl = "" };
        Apply(item, request);
        db.Advertisements.Add(item);
        Audit(db, user, item.Id, "advertisement_created");
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Results.Created($"/api/v1/admin/advertisements/{item.Id}", item);
    }

    private static async Task<IResult> Update(Guid id, AdvertisementRequest request, ClaimsPrincipal user, CommerceDbContext db, CancellationToken ct)
    {
        if (!Valid(request) || request.Version is null or < 1) return Error(400, "invalid_advertisement", "Valid advertisement fields and the current version are required.");
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var item = await db.Advertisements.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[Advertisements] WITH(UPDLOCK,HOLDLOCK) WHERE [Id]={id}").SingleOrDefaultAsync(ct);
        if (item is null || item.DeletedAt is not null) return Results.NotFound();
        if (item.Version != request.Version || await Overlaps(id, request, db, ct)) return Conflict();
        Apply(item, request); item.Version++;
        Audit(db, user, id, "advertisement_updated");
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Results.Ok(item);
    }

    private static async Task<IResult> Delete(Guid id, ClaimsPrincipal user, CommerceDbContext db, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var changed = await db.Advertisements.Where(x => x.Id == id && x.DeletedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(x => x.Enabled, false).SetProperty(x => x.DeletedAt, DateTimeOffset.UtcNow)
                .SetProperty(x => x.Version, x => x.Version + 1), ct);
        if (changed == 0) return Results.NotFound();
        Audit(db, user, id, "advertisement_deleted");
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Results.NoContent();
    }

    // Lock the indexed placement range, including an empty range, before reserving a time window.
    private static Task<bool> Overlaps(Guid id, AdvertisementRequest request, CommerceDbContext db, CancellationToken ct) =>
        db.Advertisements.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[Advertisements] WITH(UPDLOCK,HOLDLOCK) WHERE [Placement]={request.Placement}")
            .AnyAsync(x => x.Id != id && x.DeletedAt == null && x.Enabled && request.Enabled &&
                x.StartsAt < request.EndsAt && x.EndsAt > request.StartsAt, ct);

    private static bool Valid(AdvertisementRequest r) =>
        !string.IsNullOrWhiteSpace(r.Title) && r.Title.Length <= 200 &&
        !string.IsNullOrWhiteSpace(r.AdvertiserName) && r.AdvertiserName.Length <= 200 &&
        !string.IsNullOrWhiteSpace(r.ContactInfo) && r.ContactInfo.Length <= 500 &&
        r.Placement is "left" or "right" && CommerceAssetUrl.ValidImage(r.ImageUrl) && CommerceAssetUrl.Valid(r.TargetUrl) &&
        r.StartsAt >= DateTimeOffset.UnixEpoch && r.EndsAt > r.StartsAt && r.FeeVnd is >= 0 and <= 1_000_000_000_000;

    private static void Apply(Advertisement item, AdvertisementRequest r)
    {
        item.Title = r.Title.Trim(); item.AdvertiserName = r.AdvertiserName.Trim(); item.ContactInfo = r.ContactInfo.Trim();
        item.Placement = r.Placement; item.ImageUrl = r.ImageUrl; item.TargetUrl = r.TargetUrl;
        item.StartsAt = r.StartsAt; item.EndsAt = r.EndsAt; item.FeeVnd = r.FeeVnd; item.Enabled = r.Enabled;
    }

    private static void Audit(CommerceDbContext db, ClaimsPrincipal user, Guid id, string action)
    {
        var actor = user.FindFirstValue(ClaimTypes.NameIdentifier)!;
        db.AdminAuditEvents.Add(new AdminAuditEvent { ActorUserId = actor, TargetUserId = actor, Action = action, Detail = id.ToString() });
    }
    private static IResult Conflict() => Error(409, "advertisement_conflict", "Reload the current version or choose a free placement/time window.");
    private static IResult Error(int status, string title, string detail) => Results.Problem(statusCode: status, title: title, detail: detail);
}

public sealed record AdvertisementRequest(string Title, string AdvertiserName, string ContactInfo, string Placement,
    string ImageUrl, string TargetUrl, DateTimeOffset StartsAt, DateTimeOffset EndsAt, long FeeVnd, bool Enabled, int? Version = null);
