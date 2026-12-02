using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;

namespace Net108Khai.Api.Features;

public static class AiInvocationEndpoints
{
    public static void MapAiInvocationEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/v1/admin/ai/invocations")
            .RequireAuthorization(policy => policy.RequireRole("Admin"));
        group.MapGet("/", List);
        group.MapGet("/{id:guid}", Get);
    }

    private static async Task<IResult> List(int? page, int? statusCode, bool? incompleteOnly,
        CommerceDbContext db, CancellationToken ct)
    {
        if (page is < 1 or > 10000 || statusCode is < 100 or > 599)
            return Results.Problem(statusCode: 400, title: "invalid_query");
        var query = db.AiInvocations.AsNoTracking();
        if (statusCode.HasValue) query = query.Where(x => x.StatusCode == statusCode.Value);
        if (incompleteOnly == true) query = query.Where(x => x.CompletedAt == null);
        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(x => x.StartedAt).ThenByDescending(x => x.Id)
            .Skip(((page ?? 1) - 1) * 50).Take(50).ToListAsync(ct);
        return Results.Ok(new { items, total, page = page ?? 1, pageSize = 50 });
    }

    private static async Task<IResult> Get(Guid id, CommerceDbContext db, CancellationToken ct)
    {
        var invocation = await db.AiInvocations.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
        return invocation is null ? Results.NotFound() : Results.Ok(invocation);
    }
}
