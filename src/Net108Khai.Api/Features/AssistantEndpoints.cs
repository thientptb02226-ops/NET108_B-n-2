using Microsoft.EntityFrameworkCore;
using System.Diagnostics;
using Net108Khai.Api.Data;
using Net108Khai.Api.Infrastructure;

namespace Net108Khai.Api.Features;

public static class AssistantEndpoints
{
    public static void MapAssistantEndpoints(this WebApplication app)
    {
        app.MapPost("/api/v1/assistant/recommend", Recommend)
            .RequireAuthorization().RequireRateLimiting("assistant");
    }

    private static async Task<IResult> Recommend(RecommendRequest request, CommerceDbContext db,
        AiSelectionGateway gateway, HttpContext context, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Message) || request.Message.Length > 1000)
            return Results.Problem(statusCode: 400, title: "invalid_message", detail: "Message must be 1-1000 characters.");
        if (!gateway.IsConfigured)
            return Results.Problem(statusCode: 503, title: "ai_unavailable", detail: "AI provider is not configured.");

        var catalog = await db.Variants.AsNoTracking().Where(v => v.IsActive && v.Product.IsPublished)
            .OrderBy(v => v.Sku).Take(201)
            .Select(v => new CatalogFact(v.Id, v.SellerId, v.Sku, v.Product.Name, v.Name, v.Product.Description, v.PriceVnd, v.Stock))
            .ToListAsync(ct);
        if (catalog.Count > 200)
            return Results.Problem(statusCode: 503, title: "catalog_search_required", detail: "Catalog exceeds the current AI selection limit.");

        var selection = await gateway.SelectAsync(request.Message,
            catalog.Select(x => new { x.VariantId, x.SellerId, x.Sku, x.ProductName, x.VariantName, x.Description }),
            Activity.Current?.TraceId.ToString() ?? context.TraceIdentifier, ct);
        if (selection.Error is not null)
            return Results.Problem(statusCode: selection.StatusCode, title: selection.Error,
                detail: "AI selection is unavailable. Please try again later.",
                extensions: new Dictionary<string, object?> { ["invocationId"] = selection.InvocationId,
                    ["promptVersion"] = AiSelectionGateway.PromptVersion });
        var catalogIds = catalog.Select(x => x.VariantId).ToHashSet();
        var ids = selection.VariantIds!.Where(catalogIds.Contains).ToArray();
        var current = await db.Variants.AsNoTracking()
            .Where(v => ids.Contains(v.Id) && v.IsActive && v.Product.IsPublished)
            .Select(v => new CatalogFact(v.Id, v.SellerId, v.Sku, v.Product.Name, v.Name, v.Product.Description, v.PriceVnd, v.Stock))
            .ToDictionaryAsync(v => v.VariantId, ct);
        var chosen = ids.Where(current.ContainsKey).Select(id => current[id]).ToList();
        return Results.Ok(new
        {
            answer = chosen.Count == 0 ? "Chưa tìm thấy sản phẩm phù hợp trong danh mục hiện có." : "Đây là các sản phẩm có thể phù hợp. Giá và tồn kho được lấy từ hệ thống.",
            currency = "VND", products = chosen,
            selection.InvocationId, promptVersion = AiSelectionGateway.PromptVersion,
            checkedAt = DateTimeOffset.UtcNow
        });
    }

    private sealed record CatalogFact(Guid VariantId, Guid SellerId, string Sku, string ProductName, string VariantName,
        string Description, long PriceVnd, int Stock);
}

public sealed record RecommendRequest(string Message);
