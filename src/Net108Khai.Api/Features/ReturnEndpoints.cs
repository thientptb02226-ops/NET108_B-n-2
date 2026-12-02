using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;
using Net108Khai.Api.Infrastructure;

namespace Net108Khai.Api.Features;

public static class ReturnEndpoints
{
    public static void MapReturnEndpoints(this WebApplication app)
    {
        var mine = app.MapGroup("/api/v1/orders/{orderId:guid}/returns").RequireAuthorization();
        mine.MapPost("/", Request);
        mine.MapGet("/", ListMine);
        var staff = app.MapGroup("/api/v1/admin/returns")
            .RequireAuthorization(policy => policy.RequireRole("Admin", "SupportAgent"));
        staff.MapGet("/", ListAdmin);
        staff.MapGet("/{id:guid}", GetAdmin);
        staff.MapPost("/{id:guid}/decision", Decide);
    }

    private static async Task<IResult> Request(Guid orderId, ReturnRequest request,
        ClaimsPrincipal principal, CommerceDbContext db, CancellationToken ct)
    {
        var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Results.Unauthorized();
        if (request.Reason is not { Length: > 0 and <= 1000 } || string.IsNullOrWhiteSpace(request.Reason) ||
            request.Lines is not { Count: > 0 and <= 50 } ||
            request.Lines.Any(x => x.VariantId == Guid.Empty || x.Quantity is < 1 or > 100) ||
            request.Lines.Select(x => x.VariantId).Distinct().Count() != request.Lines.Count)
            return Error(400, "invalid_return", "Reason and unique item quantities are required.");
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var order = (await db.Orders.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[Orders] WITH (UPDLOCK, HOLDLOCK) WHERE [Id] = {orderId}")
            .ToListAsync(ct)).SingleOrDefault();
        if (order is null || order.UserId != userId) return Results.NotFound();
        if (order.Status != OrderStatuses.Delivered || order.DeliveredAt is null)
            return Error(409, "not_delivered", "A return can be requested after delivery is confirmed.");
        if (DateTimeOffset.UtcNow > order.DeliveredAt.Value.AddDays(7))
            return Error(409, "return_window_closed", "The seven-day return request window has closed.");
        var ordered = await db.OrderItems.AsNoTracking().Where(x => x.OrderId == orderId)
            .ToDictionaryAsync(x => x.VariantId, x => x.Quantity, ct);
        var claimed = await (from line in db.Set<ReturnLine>().AsNoTracking()
            join existingCase in db.ReturnCases.AsNoTracking() on line.ReturnCaseId equals existingCase.Id
            where existingCase.OrderId == orderId && existingCase.Status != "rejected"
            group line by line.VariantId into groupLines
            select new { VariantId = groupLines.Key, Quantity = groupLines.Sum(x => x.Quantity) })
            .ToDictionaryAsync(x => x.VariantId, x => x.Quantity, ct);
        if (request.Lines.Any(x => !ordered.TryGetValue(x.VariantId, out var bought) ||
            bought - claimed.GetValueOrDefault(x.VariantId) < x.Quantity))
            return Error(409, "return_quantity_exceeded", "Requested quantity exceeds items still eligible for return.");
        var returnCase = new ReturnCase { OrderId = orderId, UserId = userId,
            Reason = request.Reason.Trim() };
        foreach (var line in request.Lines)
            returnCase.Lines.Add(new ReturnLine { ReturnCaseId = returnCase.Id,
                VariantId = line.VariantId, Quantity = line.Quantity });
        db.ReturnCases.Add(returnCase);
        CommerceOutbox.Record(db, "return_requested", returnCase.Id,
            new { returnCaseId = returnCase.Id, orderId });
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Results.Created($"/api/v1/orders/{orderId}/returns", View(returnCase));
    }

    private static async Task<IResult> ListMine(Guid orderId, ClaimsPrincipal principal,
        CommerceDbContext db, CancellationToken ct)
    {
        var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Results.Unauthorized();
        if (!await db.Orders.AnyAsync(x => x.Id == orderId && x.UserId == userId, ct))
            return Results.NotFound();
        var cases = await db.ReturnCases.AsNoTracking().AsSplitQuery().Include(x => x.Lines)
            .Where(x => x.OrderId == orderId).OrderByDescending(x => x.CreatedAt).ToListAsync(ct);
        return Results.Ok(new { items = cases.Select(View) });
    }

    private static async Task<IResult> ListAdmin(string? status, int? page,
        CommerceDbContext db, CancellationToken ct)
    {
        if (status is not null && status is not ("requested" or "approved" or "rejected"))
            return Error(400, "invalid_status", "Unknown return status.");
        if (page is < 1 or > 10000) return Error(400, "invalid_page", "Page must be between 1 and 10000.");
        var query = db.ReturnCases.AsNoTracking();
        if (status is not null) query = query.Where(x => x.Status == status);
        var total = await query.CountAsync(ct);
        var cases = await query.OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id)
            .Skip(((page ?? 1) - 1) * 20).Take(20).Include(x => x.Lines).ToListAsync(ct);
        return Results.Ok(new { items = cases.Select(View), total, page = page ?? 1, pageSize = 20 });
    }

    private static async Task<IResult> GetAdmin(Guid id, CommerceDbContext db, CancellationToken ct)
    {
        var returnCase = await db.ReturnCases.AsNoTracking().Include(x => x.Lines)
            .SingleOrDefaultAsync(x => x.Id == id, ct);
        return returnCase is null ? Results.NotFound() : Results.Ok(View(returnCase));
    }

    private static async Task<IResult> Decide(Guid id, ReturnDecision request,
        ClaimsPrincipal principal, CommerceDbContext db, CancellationToken ct)
    {
        if (request.Status is not ("approved" or "rejected") || request.Note is { Length: > 1000 })
            return Error(400, "invalid_decision", "Choose approved or rejected; note must be at most 1000 characters.");
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var returnCase = (await db.ReturnCases.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[ReturnCases] WITH (UPDLOCK, HOLDLOCK) WHERE [Id] = {id}")
            .ToListAsync(ct)).SingleOrDefault();
        if (returnCase is null) return Results.NotFound();
        if (returnCase.Status != "requested")
            return Error(409, "return_already_decided", "This return request already has a decision.");
        returnCase.Status = request.Status;
        returnCase.DecisionNote = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim();
        returnCase.DecidedByUserId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        returnCase.DecidedAt = DateTimeOffset.UtcNow;
        CommerceOutbox.Record(db, "return_decided", returnCase.Id,
            new { returnCaseId = returnCase.Id, returnCase.OrderId, returnCase.Status });
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Results.Ok(new { returnCase.Id, returnCase.Status, returnCase.DecidedAt });
    }

    private static object View(ReturnCase item) => new
    {
        item.Id, item.OrderId, item.Reason, item.Status, item.DecisionNote,
        item.CreatedAt, item.DecidedAt,
        lines = item.Lines.OrderBy(x => x.VariantId).Select(x => new { x.VariantId, x.Quantity })
    };

    private static IResult Error(int status, string code, string detail) =>
        Results.Problem(statusCode: status, title: code, detail: detail);
}

public sealed record ReturnRequest(string Reason, List<ReturnLineRequest> Lines);
public sealed record ReturnLineRequest(Guid VariantId, int Quantity);
public sealed record ReturnDecision(string Status, string? Note);
