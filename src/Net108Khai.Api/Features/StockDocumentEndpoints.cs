using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;

namespace Net108Khai.Api.Features;

public static class StockDocumentEndpoints
{
    public static void MapStockDocumentEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/v1/admin/wms/stock-documents")
            .RequireAuthorization(policy => policy.RequireRole("Admin", "InventoryManager"))
            .RequireRateLimiting("account");
        group.MapGet("/", List);
        group.MapGet("/{id:guid}", Get);
        group.MapPut("/{id:guid}", Create);
        group.MapPost("/{id:guid}/cancel", Cancel);
        group.MapPost("/{id:guid}/post", Post).RequireAuthorization(policy => policy.RequireRole("Admin"));
    }

    private static async Task<IResult> List(Guid? warehouseId, string? status, string? type, int? page,
        ClaimsPrincipal actor, CommerceDbContext db, CancellationToken ct)
    {
        if (page is < 1 or > 10000 || status is not null and not ("draft" or "posted" or "cancelled") ||
            type is not null and not ("receipt" or "issue")) return Error(400, "invalid_query");
        var query = db.StockDocuments.AsNoTracking().AsQueryable();
        if (!actor.IsInRole("Admin"))
        {
            var userId = actor.FindFirstValue(ClaimTypes.NameIdentifier);
            query = query.Where(x => db.WarehouseUserGrants.Any(g => g.UserId == userId && g.WarehouseId == x.WarehouseId));
        }
        if (warehouseId.HasValue) query = query.Where(x => x.WarehouseId == warehouseId.Value);
        if (status is not null) query = query.Where(x => x.Status == status);
        if (type is not null) query = query.Where(x => x.Type == type);
        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(x => x.CreatedAt).ThenByDescending(x => x.Id)
            .Skip(((page ?? 1) - 1) * 50).Take(50)
            .Select(x => new { x.Id, x.WarehouseId, x.SupplierId, x.Type, x.Status, x.Reason,
                x.CreatedByUserId, x.CreatedAt, x.PostedByUserId, x.PostedAt, x.CancelledAt,
                lineCount = x.Lines.Count }).ToListAsync(ct);
        return Results.Ok(new { items, total, page = page ?? 1, pageSize = 50 });
    }

    private static async Task<IResult> Get(Guid id, ClaimsPrincipal actor, CommerceDbContext db, CancellationToken ct)
    {
        var document = await db.StockDocuments.AsNoTracking().Include(x => x.Lines).SingleOrDefaultAsync(x => x.Id == id, ct);
        if (document is null || !await WarehouseEndpoints.CanAccessWarehouse(db, actor, document.WarehouseId, ct))
            return Results.NotFound();
        return Results.Ok(View(document));
    }

    private static async Task<IResult> Create(Guid id, StockDocumentRequest request, ClaimsPrincipal actor,
        CommerceDbContext db, CancellationToken ct)
    {
        if (id == Guid.Empty || request.WarehouseId == Guid.Empty || request.Type is not ("receipt" or "issue") ||
            string.IsNullOrWhiteSpace(request.Reason) || request.Reason.Length > 200 || request.Reason.Any(char.IsControl) ||
            request.Lines is not { Count: > 0 and <= 100 } ||
            request.Lines.Any(x => x is null || x.VariantId == Guid.Empty || x.Quantity is < 1 or > 100000) ||
            request.Lines.Select(x => x.VariantId).Distinct().Count() != request.Lines.Count ||
            (request.Type == "issue" && request.SupplierId is not null)) return Error(400, "invalid_stock_document");
        if (!await WarehouseEndpoints.CanAccessWarehouse(db, actor, request.WarehouseId, ct)) return Results.NotFound();
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var prior = await LockDocument(db, id, ct);
        if (prior is not null)
        {
            if (prior.CreatedByUserId != actor.FindFirstValue(ClaimTypes.NameIdentifier)) return Results.NotFound();
            await db.Entry(prior).Collection(x => x.Lines).LoadAsync(ct);
            return prior.WarehouseId == request.WarehouseId && prior.SupplierId == request.SupplierId &&
                prior.Type == request.Type && prior.Reason == request.Reason.Trim() && prior.Lines.Count == request.Lines.Count &&
                prior.Lines.All(x => request.Lines.Any(l => l.VariantId == x.VariantId && l.Quantity == x.Quantity))
                ? Results.Ok(View(prior)) : Error(409, "document_payload_conflict");
        }
        var warehouse = await db.Warehouses.AsNoTracking().SingleOrDefaultAsync(x => x.Id == request.WarehouseId && x.IsActive, ct);
        if (warehouse is null) return Error(400, "invalid_warehouse");
        if (request.SupplierId is { } supplier && !await db.WarehouseSuppliers.AnyAsync(x =>
                x.Id == supplier && x.SellerId == warehouse.SellerId && x.IsActive, ct)) return Error(400, "invalid_supplier");
        var ids = request.Lines.Select(x => x.VariantId).ToArray();
        var variants = await db.Variants.AsNoTracking().Where(x => ids.Contains(x.Id) && x.SellerId == warehouse.SellerId && x.IsActive)
            .ToDictionaryAsync(x => x.Id, ct);
        if (variants.Count != ids.Length) return Error(400, "invalid_variant");
        var document = new StockDocument
        {
            Id = id, WarehouseId = warehouse.Id, SupplierId = request.SupplierId, Type = request.Type,
            Reason = request.Reason.Trim(), CreatedByUserId = actor.FindFirstValue(ClaimTypes.NameIdentifier)!,
            Lines = request.Lines.Select(x => new StockDocumentLine
                { DocumentId = id, VariantId = x.VariantId, Sku = variants[x.VariantId].Sku, Quantity = x.Quantity }).ToList()
        };
        db.StockDocuments.Add(document);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return Results.Created($"/api/v1/admin/wms/stock-documents/{id}", View(document));
    }

    private static async Task<IResult> Post(Guid id, ClaimsPrincipal actor, CommerceDbContext db, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var document = await LockDocument(db, id, ct);
        if (document is null) return Results.NotFound();
        await db.Entry(document).Collection(x => x.Lines).LoadAsync(ct);
        if (document.Status == "posted") return Results.Ok(View(document));
        if (document.Status != "draft") return Error(409, "invalid_document_state");
        if (document.Lines.Count == 0) return Error(409, "empty_document");
        var warehouse = await db.Warehouses.AsNoTracking().SingleAsync(x => x.Id == document.WarehouseId, ct);
        if (!warehouse.IsActive) return Error(409, "warehouse_inactive");
        var actorId = actor.FindFirstValue(ClaimTypes.NameIdentifier)!;
        foreach (var line in document.Lines.OrderBy(x => x.VariantId))
        {
            var variant = (await db.Variants.FromSqlInterpolated(
                $"SELECT * FROM [commerce].[ProductVariants] WITH (UPDLOCK,HOLDLOCK,ROWLOCK) WHERE [Id]={line.VariantId}")
                .ToListAsync(ct)).SingleOrDefault();
            if (variant is null || !variant.IsActive || variant.SellerId != warehouse.SellerId) return Error(409, "variant_unavailable");
            var balance = await db.WarehouseStocks.SingleOrDefaultAsync(x => x.VariantId == line.VariantId && x.WarehouseId == warehouse.Id, ct);
            var delta = document.Type == "receipt" ? line.Quantity : -line.Quantity;
            var nextGlobal = (long)variant.Stock + delta;
            var nextWarehouse = (long)(balance?.Quantity ?? 0) + delta;
            if (nextGlobal is < 0 or > int.MaxValue || nextWarehouse is < 0 or > int.MaxValue)
                return Error(409, "invalid_stock");
            if (balance is null)
            {
                balance = new WarehouseStock { VariantId = variant.Id, WarehouseId = warehouse.Id };
                db.WarehouseStocks.Add(balance);
            }
            variant.Stock = (int)nextGlobal;
            balance.Quantity = (int)nextWarehouse;
            db.InventoryMovements.Add(new InventoryMovement { VariantId = variant.Id, Delta = delta,
                Reason = document.Type, ActorUserId = actorId, StockDocumentId = id });
            db.WarehouseMovements.Add(new WarehouseMovement { VariantId = variant.Id, WarehouseId = warehouse.Id,
                Delta = delta, Reason = document.Type, ActorUserId = actorId, StockDocumentId = id });
        }
        document.Status = "posted";
        document.PostedAt = DateTimeOffset.UtcNow;
        document.PostedByUserId = actorId;
        db.AdminAuditEvents.Add(new AdminAuditEvent { ActorUserId = actorId,
            TargetUserId = document.CreatedByUserId, Action = "stock_" + document.Type + "_posted", Detail = id.ToString() });
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return Results.Ok(View(document));
    }

    private static async Task<IResult> Cancel(Guid id, ClaimsPrincipal actor, CommerceDbContext db, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var document = await LockDocument(db, id, ct);
        if (document is null || !await WarehouseEndpoints.CanAccessWarehouse(db, actor, document.WarehouseId, ct)) return Results.NotFound();
        if (!actor.IsInRole("Admin") && document.CreatedByUserId != actor.FindFirstValue(ClaimTypes.NameIdentifier)) return Results.Forbid();
        if (document.Status == "posted") return Error(409, "invalid_document_state");
        if (document.Status == "cancelled") return Results.NoContent();
        document.Status = "cancelled";
        document.CancelledAt ??= DateTimeOffset.UtcNow;
        db.AdminAuditEvents.Add(new AdminAuditEvent { ActorUserId = actor.FindFirstValue(ClaimTypes.NameIdentifier)!,
            TargetUserId = document.CreatedByUserId, Action = "stock_document_cancelled", Detail = id.ToString() });
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return Results.NoContent();
    }

    private static async Task<StockDocument?> LockDocument(CommerceDbContext db, Guid id, CancellationToken ct) =>
        (await db.StockDocuments.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[StockDocuments] WITH (UPDLOCK,HOLDLOCK,ROWLOCK) WHERE [Id]={id}")
            .ToListAsync(ct)).SingleOrDefault();

    private static object View(StockDocument document) => new
    {
        document.Id, document.WarehouseId, document.SupplierId, document.Type, document.Status, document.Reason,
        document.CreatedByUserId, document.CreatedAt, document.PostedByUserId, document.PostedAt, document.CancelledAt,
        lines = document.Lines.OrderBy(x => x.Sku).Select(x => new { x.VariantId, x.Sku, x.Quantity })
    };

    private static IResult Error(int status, string code) => Results.Problem(statusCode: status, title: code);
    public sealed record StockDocumentRequest(Guid WarehouseId, string Type, string Reason, List<StockLineRequest> Lines, Guid? SupplierId = null);
    public sealed record StockLineRequest(Guid VariantId, int Quantity);
}
