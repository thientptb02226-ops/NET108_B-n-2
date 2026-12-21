using System.Security.Claims;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;
using Net108Khai.Api.Infrastructure;

namespace Net108Khai.Api.Features;

public static class KnowledgeEndpoints
{
    public static void MapKnowledgeEndpoints(this WebApplication app)
    {
        app.MapGet("/api/v1/knowledge/search", Search);
        app.MapGet("/api/v1/knowledge/retrieve", Retrieve).RequireRateLimiting("account");
        var editor = app.MapGroup("/api/v1/admin/knowledge")
            .RequireAuthorization(policy => policy.RequireRole("Admin", "SupportAgent"));
        editor.MapGet("/", ListAdmin);
        editor.MapGet("/{id:guid}", GetAdmin);
        editor.MapGet("/{id:guid}/revisions", ListRevisions);
        editor.MapGet("/{id:guid}/revisions/{revisionId:guid}", GetRevision);
        editor.MapPut("/{id:guid}", SaveDraft);
        editor.MapPost("/{id:guid}/approve", Approve)
            .RequireAuthorization(policy => policy.RequireRole("Admin"));
        editor.MapPost("/{id:guid}/withdraw", Withdraw)
            .RequireAuthorization(policy => policy.RequireRole("Admin"));
        editor.MapPost("/{id:guid}/index", Reindex)
            .RequireAuthorization(policy => policy.RequireRole("Admin")).RequireRateLimiting("account");
    }

    private static async Task<IResult> Search(string? q, string? locale, ClaimsPrincipal principal,
        CommerceDbContext db, CancellationToken ct)
    {
        if (q is null || q.Trim().Length is < 2 or > 100 || locale is not null and not "vi-VN")
            return Error(400, "invalid_query", "Search needs 2–100 characters and a supported locale.");
        var term = q.Trim();
        var now = DateTimeOffset.UtcNow;
        var query = db.KnowledgeDocuments.AsNoTracking().Where(x => x.Status == "approved" &&
            x.Locale == (locale ?? "vi-VN") && x.EffectiveFrom <= now &&
            (x.EffectiveUntil == null || x.EffectiveUntil > now) &&
            (x.Title.Contains(term) || x.Content.Contains(term)));
        var isStaff = principal.IsInRole("Admin") || principal.IsInRole("SupportAgent");
        if (!isStaff && principal.Identity?.IsAuthenticated != true)
            query = query.Where(x => x.Audience == "public");
        else if (!isStaff)
            query = query.Where(x => x.Audience == "public" || x.Audience == "authenticated");
        var matches = await query.OrderByDescending(x => x.ApprovedAt).ThenBy(x => x.Id).Take(20).ToListAsync(ct);
        return Results.Ok(new { items = matches.Select(x => new
        {
            x.Id, x.Title, snippet = x.Content.Length > 300 ? x.Content[..300] : x.Content,
            x.SourceUrl, x.Version, x.Locale, x.Audience, x.EffectiveFrom, x.EffectiveUntil
        }) });
    }

    private static async Task<IResult> ListAdmin(string? status, int? page,
        CommerceDbContext db, CancellationToken ct)
    {
        if (status is not null && status is not ("draft" or "approved" or "withdrawn"))
            return Error(400, "invalid_status", "Unknown knowledge status.");
        if (page is < 1 or > 10000) return Error(400, "invalid_page", "Page must be between 1 and 10000.");
        var query = db.KnowledgeDocuments.AsNoTracking();
        if (status is not null) query = query.Where(x => x.Status == status);
        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(x => x.UpdatedAt).ThenBy(x => x.Id)
            .Skip(((page ?? 1) - 1) * 20).Take(20)
            .Select(x => new { x.Id, x.Title, x.Status, x.Version, x.Audience,
                x.Locale, x.ApprovedAt, x.UpdatedAt }).ToListAsync(ct);
        return Results.Ok(new { items, total, page = page ?? 1, pageSize = 20 });
    }

    private static async Task<IResult> GetAdmin(Guid id, CommerceDbContext db, CancellationToken ct)
    {
        var document = await db.KnowledgeDocuments.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
        return document is null ? Results.NotFound() : Results.Ok(document);
    }

    private static async Task<IResult> ListRevisions(Guid id, int? page, CommerceDbContext db, CancellationToken ct)
    {
        if (page is < 1 or > 10000) return Error(400, "invalid_page", "Page must be between 1 and 10000.");
        if (!await db.KnowledgeDocuments.AnyAsync(x => x.Id == id, ct)) return Results.NotFound();
        var query = db.KnowledgeRevisions.AsNoTracking().Where(x => x.DocumentId == id);
        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(x => x.RecordedAt).ThenByDescending(x => x.Id)
            .Skip(((page ?? 1) - 1) * 20).Take(20)
            .Select(x => new { x.Id, x.Version, x.Action, x.ActorUserId, x.RecordedAt }).ToListAsync(ct);
        return Results.Ok(new { items, total, page = page ?? 1, pageSize = 20 });
    }

    private static async Task<IResult> GetRevision(Guid id, Guid revisionId, CommerceDbContext db, CancellationToken ct)
    {
        var revision = await db.KnowledgeRevisions.AsNoTracking()
            .SingleOrDefaultAsync(x => x.DocumentId == id && x.Id == revisionId, ct);
        return revision is null ? Results.NotFound() : Results.Ok(new
        {
            revision.Id, revision.Version, revision.Action, revision.ActorUserId, revision.RecordedAt,
            snapshot = JsonSerializer.Deserialize<JsonElement>(revision.SnapshotJson)
        });
    }

    private static KnowledgeRevision RecordRevision(CommerceDbContext db, KnowledgeDocument document, string action, ClaimsPrincipal principal)
    {
        var revision = new KnowledgeRevision
        {
            DocumentId = document.Id, Version = document.Version, Action = action,
            ActorUserId = principal.FindFirstValue(ClaimTypes.NameIdentifier),
            SnapshotJson = JsonSerializer.Serialize(document, new JsonSerializerOptions(JsonSerializerDefaults.Web))
        };
        db.KnowledgeRevisions.Add(revision);
        return revision;
    }

    private static async Task<IResult> SaveDraft(Guid id, KnowledgeDraftRequest request, ClaimsPrincipal principal,
        CommerceDbContext db, CancellationToken ct)
    {
        if (id == Guid.Empty || !Valid(request))
            return Error(400, "invalid_knowledge", "Title, content, HTTPS source, audience and dates are required.");
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var document = (await db.KnowledgeDocuments.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[KnowledgeDocuments] WITH (UPDLOCK, HOLDLOCK) WHERE [Id] = {id}")
            .ToListAsync(ct)).SingleOrDefault();
        if (document is null)
        {
            if (request.Version != 0) return Error(409, "version_conflict", "New documents require version 0.");
            document = new KnowledgeDocument { Id = id, Title = request.Title.Trim(),
                Content = request.Content.Trim(), SourceUrl = request.SourceUrl.Trim() };
            db.KnowledgeDocuments.Add(document);
        }
        else
        {
            if (request.Version != document.Version)
                return Error(409, "version_conflict", "Document changed; reload before editing.");
            document.Version++;
        }
        document.Title = request.Title.Trim(); document.Content = request.Content.Trim();
        document.SourceUrl = request.SourceUrl.Trim(); document.Locale = "vi-VN";
        document.Audience = request.Audience; document.EffectiveFrom = request.EffectiveFrom;
        document.EffectiveUntil = request.EffectiveUntil;
        document.Status = "draft"; document.ApprovedAt = null; document.ApprovedByUserId = null;
        document.UpdatedAt = DateTimeOffset.UtcNow;
        await KnowledgeIndex.Invalidate(db, id, ct);
        RecordRevision(db, document, "draft_saved", principal);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Results.Ok(document);
    }

    private static async Task<IResult> Approve(Guid id, ClaimsPrincipal principal,
        CommerceDbContext db, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var document = (await db.KnowledgeDocuments.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[KnowledgeDocuments] WITH (UPDLOCK, HOLDLOCK) WHERE [Id] = {id}")
            .ToListAsync(ct)).SingleOrDefault();
        if (document is null) return Results.NotFound();
        if (document.Status != "draft")
            return Error(409, "invalid_knowledge_state", "Only a draft can be approved.");
        document.Status = "approved";
        document.ApprovedAt = DateTimeOffset.UtcNow;
        document.ApprovedByUserId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        document.UpdatedAt = document.ApprovedAt.Value;
        var revision = RecordRevision(db, document, "approved", principal);
        await KnowledgeIndex.Replace(db, document, revision, ct);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Results.Ok(new { document.Id, document.Status, document.Version, document.ApprovedAt });
    }

    private static async Task<IResult> Withdraw(Guid id, ClaimsPrincipal principal, CommerceDbContext db, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var document = (await db.KnowledgeDocuments.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[KnowledgeDocuments] WITH (UPDLOCK, HOLDLOCK) WHERE [Id] = {id}")
            .ToListAsync(ct)).SingleOrDefault();
        if (document is null) return Results.NotFound();
        if (document.Status != "approved")
            return Error(409, "invalid_knowledge_state", "Only an approved document can be withdrawn.");
        document.Status = "withdrawn";
        document.UpdatedAt = DateTimeOffset.UtcNow;
        await KnowledgeIndex.Invalidate(db, id, ct);
        RecordRevision(db, document, "withdrawn", principal);
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Results.Ok(new { document.Id, document.Status, document.Version });
    }

    private static async Task<IResult> Reindex(Guid id, ClaimsPrincipal principal, CommerceDbContext db, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var document = (await db.KnowledgeDocuments.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[KnowledgeDocuments] WITH(UPDLOCK,HOLDLOCK) WHERE [Id]={id}").ToListAsync(ct)).SingleOrDefault();
        if (document is null) return Results.NotFound();
        if (document.Status != "approved") return Error(409, "invalid_knowledge_state", "Only approved documents can be indexed.");
        var candidates = await db.KnowledgeRevisions.AsNoTracking().Where(x => x.DocumentId == id && x.Version == document.Version &&
            (x.Action == "approved" || x.Action == "baseline")).OrderByDescending(x => x.RecordedAt).Take(10).ToListAsync(ct);
        var revision = candidates.FirstOrDefault(x => KnowledgeIndex.MatchesSnapshot(document, x));
        if (revision is null) return Error(409, "index_revision_missing", "The approved source has no matching revision. Review and approve a new version.");
        await KnowledgeIndex.Replace(db, document, revision, ct);
        var actorId = principal.FindFirstValue(ClaimTypes.NameIdentifier)!;
        db.AdminAuditEvents.Add(new AdminAuditEvent { ActorUserId = actorId, TargetUserId = actorId,
            Action = "knowledge_reindexed", Detail = document.Id.ToString() });
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Results.Ok(new { document.Id, document.Version, revisionId = revision.Id, pipelineVersion = KnowledgeIndex.PipelineVersion });
    }

    private static async Task<IResult> Retrieve(string? q, string? locale, ClaimsPrincipal principal,
        CommerceDbContext db, CancellationToken ct)
    {
        if (q is null || q.Trim().Length is < 2 or > 100 || locale is not null and not "vi-VN")
            return Error(400, "invalid_query", "Search needs 2–100 characters and a supported locale.");
        var terms = KnowledgeIndex.Tokenize(q);
        if (terms.Length is < 1 or > 10) return Error(400, "invalid_query", "Use 1–10 searchable words.");
        await using var tx = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable, ct);
        var now = DateTimeOffset.UtcNow;
        var source = db.KnowledgeDocuments.AsNoTracking().Where(x => x.Status == "approved" &&
            x.Locale == (locale ?? "vi-VN") && x.EffectiveFrom <= now && (x.EffectiveUntil == null || x.EffectiveUntil > now));
        var isStaff = principal.IsInRole("Admin") || principal.IsInRole("SupportAgent");
        if (!isStaff) source = principal.Identity?.IsAuthenticated == true
            ? source.Where(x => x.Audience == "public" || x.Audience == "authenticated")
            : source.Where(x => x.Audience == "public");
        // Fail closed rather than treating an incomplete index as proof that no policy exists.
        if (await source.AnyAsync(d => !db.KnowledgeChunks.Any(c => c.DocumentId == d.Id && c.Version == d.Version &&
                c.PipelineVersion == KnowledgeIndex.PipelineVersion), ct))
            return Error(503, "knowledge_index_incomplete", "An accessible approved source needs reindexing.");
        var matches = db.KnowledgeChunkTerms.Where(x => terms.Contains(x.Term)).GroupBy(x => x.ChunkId)
            .Where(g => g.Count() == terms.Length).Select(g => g.Key);
        var rows = await (from chunk in db.KnowledgeChunks.AsNoTracking()
            join document in source on new { Id = chunk.DocumentId, chunk.Version } equals new { document.Id, document.Version }
            where matches.Contains(chunk.Id) && chunk.PipelineVersion == KnowledgeIndex.PipelineVersion
            orderby document.ApprovedAt descending, document.Id, chunk.Ordinal
            select new { chunk.Id, chunk.DocumentId, chunk.RevisionId, chunk.Version, chunk.Ordinal, chunk.StartOffset,
                chunk.Text, chunk.TextHash, document.Title, document.SourceUrl, document.Audience, document.Locale,
                document.EffectiveFrom, document.EffectiveUntil }).Take(21).ToListAsync(ct);
        await tx.CommitAsync(ct);
        return Results.Ok(new { items = rows.Take(20).Select(x => new { chunkId = x.Id, x.DocumentId, x.RevisionId, x.Version, x.Ordinal,
            x.StartOffset, length = x.Text.Length, x.TextHash, excerpt = KnowledgeIndex.Excerpt(x.Text), excerptTruncated = x.Text.Length > 500, x.Title, x.SourceUrl,
            x.Audience, x.Locale, x.EffectiveFrom, x.EffectiveUntil }), retrievalMode = "lexical_all_terms",
            pipelineVersion = KnowledgeIndex.PipelineVersion, contentTrust = "untrusted_source_text", offsetUnit = "utf16", truncated = rows.Count > 20, checkedAt = now });
    }

    private static bool Valid(KnowledgeDraftRequest request) =>
        request.Version >= 0 && request.Title is { Length: > 0 and <= 200 } &&
        !string.IsNullOrWhiteSpace(request.Title) && request.Content is { Length: > 0 and <= 20000 } &&
        !string.IsNullOrWhiteSpace(request.Content) && request.SourceUrl is { Length: > 0 and <= 500 } &&
        Uri.TryCreate(request.SourceUrl, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps &&
        request.Audience is "public" or "authenticated" or "staff" &&
        request.EffectiveFrom >= DateTimeOffset.UnixEpoch &&
        (request.EffectiveUntil is null || request.EffectiveUntil > request.EffectiveFrom);

    private static IResult Error(int status, string code, string detail) =>
        Results.Problem(statusCode: status, title: code, detail: detail);
}

public sealed record KnowledgeDraftRequest(int Version, string Title, string Content, string SourceUrl,
    string Audience, DateTimeOffset EffectiveFrom, DateTimeOffset? EffectiveUntil);
