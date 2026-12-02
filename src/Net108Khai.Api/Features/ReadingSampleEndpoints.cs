using System.Security.Claims;
using System.Text.RegularExpressions;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;

namespace Net108Khai.Api.Features;

public static partial class ReadingSampleEndpoints
{
    public static void MapReadingSampleEndpoints(this WebApplication app)
    {
        var publicApi = app.MapGroup("/api/v1/reading-samples");
        publicApi.MapGet("/", ListPublic);
        publicApi.MapGet("/{slug}", GetPublic);
        publicApi.MapGet("/{slug}/chapters/{number:int}", GetChapter);

        var editor = app.MapGroup("/api/v1/admin/reading-samples")
            .RequireAuthorization(policy => policy.RequireRole("Admin", "CatalogManager"));
        editor.MapGet("/", ListAdmin);
        editor.MapGet("/{productId:guid}", GetAdmin);
        editor.MapPut("/{productId:guid}", SaveDraft);
        editor.MapPost("/{productId:guid}/publish", Publish)
            .RequireAuthorization(policy => policy.RequireRole("Admin"));
        editor.MapPost("/{productId:guid}/withdraw", Withdraw)
            .RequireAuthorization(policy => policy.RequireRole("Admin"));
    }

    private static async Task<IResult> ListPublic(string? q, int? page, int? pageSize,
        CommerceDbContext db, CancellationToken ct)
    {
        if (q?.Length > 100 || page is < 1 or > 10000 || pageSize is < 1 or > 50)
            return Error(400, "invalid_query", "Search, page or page size is invalid.");
        var query = from sample in db.ReadingSamples.AsNoTracking()
            join product in db.Products.AsNoTracking() on sample.ProductId equals product.Id
            where sample.Status == "published" && product.IsPublished && product.Category == "books"
            select new { sample, product };
        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim();
            query = query.Where(x => EF.Functions.Like(x.sample.Title, $"%{term}%") ||
                EF.Functions.Like(x.sample.Author, $"%{term}%"));
        }
        var total = await query.CountAsync(ct);
        var items = await query.OrderBy(x => x.sample.Title).ThenBy(x => x.sample.ProductId)
            .Skip(((page ?? 1) - 1) * (pageSize ?? 20)).Take(pageSize ?? 20)
            .Select(x => new { x.sample.ProductId, x.sample.Slug, x.sample.Title, x.sample.Author,
                x.product.ImageUrl, x.sample.ApprovedAt }).ToListAsync(ct);
        return Results.Ok(new { items, total, page = page ?? 1, pageSize = pageSize ?? 20 });
    }

    private static async Task<IResult> GetPublic(string slug, CommerceDbContext db, CancellationToken ct)
    {
        var sample = await PublicSample(db, slug).Include(x => x.Chapters).SingleOrDefaultAsync(ct);
        return sample is null ? Results.NotFound() : Results.Ok(new
        {
            sample.ProductId, sample.Slug, sample.Title, sample.Author, sample.ApprovedAt,
            chapters = sample.Chapters.OrderBy(x => x.Number).Select(x => new { x.Number, x.Title })
        });
    }

    private static async Task<IResult> GetChapter(string slug, int number, CommerceDbContext db, CancellationToken ct)
    {
        if (number < 1) return Results.NotFound();
        var chapter = await (from sample in PublicSample(db, slug)
            join item in db.Set<ReadingChapter>().AsNoTracking() on sample.ProductId equals item.ProductId
            where item.Number == number
            select new { sample.ProductId, sample.Slug, item.Number, item.Title, item.Content })
            .SingleOrDefaultAsync(ct);
        return chapter is null ? Results.NotFound() : Results.Ok(chapter);
    }

    private static IQueryable<ReadingSample> PublicSample(CommerceDbContext db, string slug) =>
        db.ReadingSamples.AsNoTracking().Where(x => x.Slug == slug && x.Status == "published" &&
            db.Products.Any(p => p.Id == x.ProductId && p.IsPublished && p.Category == "books"));

    private static async Task<IResult> ListAdmin(string? status, int? page, CommerceDbContext db, CancellationToken ct)
    {
        if (status is not null && status is not ("draft" or "published" or "withdrawn"))
            return Error(400, "invalid_status", "Unknown reading sample status.");
        if (page is < 1 or > 10000) return Error(400, "invalid_page", "Page must be between 1 and 10000.");
        var query = db.ReadingSamples.AsNoTracking();
        if (status is not null) query = query.Where(x => x.Status == status);
        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(x => x.UpdatedAt).ThenBy(x => x.ProductId)
            .Skip(((page ?? 1) - 1) * 20).Take(20)
            .Select(x => new { x.ProductId, x.Slug, x.Title, x.Author, x.Status,
                x.ApprovedAt, x.UpdatedAt }).ToListAsync(ct);
        return Results.Ok(new { items, total, page = page ?? 1, pageSize = 20 });
    }

    private static async Task<IResult> GetAdmin(Guid productId, CommerceDbContext db, CancellationToken ct)
    {
        var sample = await db.ReadingSamples.AsNoTracking().Include(x => x.Chapters)
            .SingleOrDefaultAsync(x => x.ProductId == productId, ct);
        return sample is null ? Results.NotFound() : Results.Ok(AdminView(sample));
    }

    private static async Task<IResult> SaveDraft(Guid productId, ReadingSampleRequest request,
        CommerceDbContext db, CancellationToken ct)
    {
        if (productId == Guid.Empty || !Valid(request))
            return Error(400, "invalid_reading_sample", "Slug, metadata and 1–30 numbered chapters are required.");
        if (!await db.Products.AnyAsync(x => x.Id == productId && x.Category == "books", ct))
            return Results.NotFound();
        if (await db.ReadingSamples.AnyAsync(x => x.Slug == request.Slug && x.ProductId != productId, ct))
            return Error(409, "slug_conflict", "Another reading sample uses this slug.");
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var sample = (await db.ReadingSamples.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[ReadingSamples] WITH (UPDLOCK, HOLDLOCK) WHERE [ProductId] = {productId}")
            .ToListAsync(ct)).SingleOrDefault();
        if (sample is null)
        {
            sample = new ReadingSample { ProductId = productId, Slug = request.Slug.Trim(),
                Title = request.Title.Trim(), Author = request.Author.Trim(),
                Source = request.Source.Trim(), RightsBasis = request.RightsBasis.Trim() };
            db.ReadingSamples.Add(sample);
        }
        else
        {
            sample.Slug = request.Slug.Trim(); sample.Title = request.Title.Trim();
            sample.Author = request.Author.Trim(); sample.Source = request.Source.Trim();
            sample.RightsBasis = request.RightsBasis.Trim();
            await db.Set<ReadingChapter>().Where(x => x.ProductId == productId).ExecuteDeleteAsync(ct);
        }
        sample.Status = "draft";
        sample.ApprovedAt = null;
        sample.ApprovedByUserId = null;
        sample.UpdatedAt = DateTimeOffset.UtcNow;
        foreach (var chapter in request.Chapters.OrderBy(x => x.Number))
            sample.Chapters.Add(new ReadingChapter { ProductId = productId, Number = chapter.Number,
                Title = chapter.Title.Trim(), Content = chapter.Content.Trim() });
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException ex) when (ex.InnerException is SqlException { Number: 2601 or 2627 })
        { return Error(409, "slug_conflict", "Another reading sample uses this slug."); }
        await tx.CommitAsync(ct);
        return Results.Ok(AdminView(sample));
    }

    private static async Task<IResult> Publish(Guid productId, ClaimsPrincipal principal,
        CommerceDbContext db, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var sample = (await db.ReadingSamples.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[ReadingSamples] WITH (UPDLOCK, HOLDLOCK) WHERE [ProductId] = {productId}")
            .ToListAsync(ct)).SingleOrDefault();
        if (sample is null) return Results.NotFound();
        await db.Entry(sample).Collection(x => x.Chapters).LoadAsync(ct);
        if (sample.Chapters.Count == 0 || string.IsNullOrWhiteSpace(sample.Source) ||
            string.IsNullOrWhiteSpace(sample.RightsBasis))
            return Error(409, "sample_incomplete", "Source, publication rights and chapters are required.");
        sample.Status = "published";
        sample.ApprovedAt = DateTimeOffset.UtcNow;
        sample.ApprovedByUserId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        sample.UpdatedAt = sample.ApprovedAt.Value;
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Results.Ok(AdminView(sample));
    }

    private static async Task<IResult> Withdraw(Guid productId, CommerceDbContext db, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var sample = (await db.ReadingSamples.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[ReadingSamples] WITH (UPDLOCK, HOLDLOCK) WHERE [ProductId] = {productId}")
            .ToListAsync(ct)).SingleOrDefault();
        if (sample is null) return Results.NotFound();
        sample.Status = "withdrawn";
        sample.UpdatedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Results.Ok(new { sample.ProductId, sample.Status, sample.UpdatedAt });
    }

    private static object AdminView(ReadingSample sample) => new
    {
        sample.ProductId, sample.Slug, sample.Title, sample.Author, sample.Source,
        sample.RightsBasis, sample.Status, sample.ApprovedAt, sample.ApprovedByUserId,
        sample.UpdatedAt, chapters = sample.Chapters.OrderBy(x => x.Number)
            .Select(x => new { x.Number, x.Title, x.Content })
    };

    private static bool Valid(ReadingSampleRequest request) =>
        request.Slug is { Length: > 0 and <= 100 } && SlugPattern().IsMatch(request.Slug) &&
        request.Title is { Length: > 0 and <= 200 } && !string.IsNullOrWhiteSpace(request.Title) &&
        request.Author is { Length: > 0 and <= 150 } && !string.IsNullOrWhiteSpace(request.Author) &&
        request.Source is { Length: > 0 and <= 500 } && !string.IsNullOrWhiteSpace(request.Source) &&
        request.RightsBasis is { Length: > 0 and <= 500 } && !string.IsNullOrWhiteSpace(request.RightsBasis) &&
        request.Chapters is { Count: > 0 and <= 30 } &&
        request.Chapters.OrderBy(x => x.Number).Select((x, index) => x.Number == index + 1 &&
            x.Title is { Length: > 0 and <= 200 } && !string.IsNullOrWhiteSpace(x.Title) &&
            x.Content is { Length: > 0 and <= 20000 } && !string.IsNullOrWhiteSpace(x.Content)).All(x => x);

    [GeneratedRegex("^[a-z0-9]+(?:-[a-z0-9]+)*$", RegexOptions.CultureInvariant)]
    private static partial Regex SlugPattern();

    private static IResult Error(int status, string code, string detail) =>
        Results.Problem(statusCode: status, title: code, detail: detail);
}

public sealed record ReadingSampleRequest(string Slug, string Title, string Author, string Source,
    string RightsBasis, List<ReadingChapterRequest> Chapters);
public sealed record ReadingChapterRequest(int Number, string Title, string Content);
