using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;

namespace Net108Khai.Api.Infrastructure;

public static class KnowledgeIndex
{
    public const string PipelineVersion = "lexical-v1";
    private static readonly Regex Words = new(@"[\p{L}\p{N}][\p{L}\p{M}\p{N}]*", RegexOptions.NonBacktracking | RegexOptions.CultureInvariant);

    public static string[] Tokenize(string text) => Words.Matches(text.Normalize(NormalizationForm.FormC).ToUpperInvariant())
        .Select(x => x.Value).Where(x => x.Length <= 80).Distinct(StringComparer.Ordinal).ToArray();

    public static List<KnowledgeChunk> Build(KnowledgeDocument document, KnowledgeRevision revision)
    {
        if (string.IsNullOrWhiteSpace(document.Content) || document.Content.Length > 20000 || document.Status != "approved" || revision.DocumentId != document.Id || revision.Version != document.Version ||
            revision.Action is not ("approved" or "baseline") || !MatchesSnapshot(document, revision))
            throw new InvalidOperationException("Only the current approved knowledge snapshot can be indexed.");
        var content = document.Content;
        var boundaries = StringInfo.ParseCombiningCharacters(content).Append(content.Length).ToArray();
        var rows = new List<KnowledgeChunk>();
        var start = 0;
        int Floor(int offset) { var i = Array.BinarySearch(boundaries, offset); return i >= 0 ? i : ~i - 1; }
        while (start < boundaries.Length - 1)
        {
            var end = Math.Max(start + 1, Floor(Math.Min(content.Length, boundaries[start] + 800)));
            if (end < boundaries.Length - 1)
            {
                for (var candidate = end; candidate > start && boundaries[candidate] >= boundaries[end] - 160; candidate--)
                    if (char.IsWhiteSpace(content[boundaries[candidate] - 1])) { end = candidate; break; }
            }
            var text = content[boundaries[start]..boundaries[end]];
            var row = new KnowledgeChunk { DocumentId = document.Id, RevisionId = revision.Id, Version = document.Version,
                Ordinal = rows.Count + 1, StartOffset = boundaries[start], Text = text,
                TextHash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(text))) };
            row.Terms = Tokenize(document.Title + " " + text).Select(term => new KnowledgeChunkTerm { ChunkId = row.Id, Term = term }).ToArray();
            rows.Add(row);
            if (end == boundaries.Length - 1) break;
            start = Math.Max(start + 1, Floor(boundaries[end] - 100));
        }
        return rows;
    }

    public static bool MatchesSnapshot(KnowledgeDocument document, KnowledgeRevision revision)
    {
        try
        {
            var snapshot = JsonSerializer.Deserialize<KnowledgeDocument>(revision.SnapshotJson, new JsonSerializerOptions(JsonSerializerDefaults.Web));
            return snapshot is not null && snapshot.Id == document.Id && snapshot.Version == document.Version && snapshot.Status == "approved" &&
                snapshot.Title == document.Title && snapshot.Content == document.Content && snapshot.SourceUrl == document.SourceUrl &&
                snapshot.Locale == document.Locale && snapshot.Audience == document.Audience &&
                snapshot.EffectiveFrom == document.EffectiveFrom && snapshot.EffectiveUntil == document.EffectiveUntil;
        }
        catch (JsonException) { return false; }
    }

    // Caller locks the document and owns the transaction; source approval and derived index commit together.
    public static async Task Replace(CommerceDbContext db, KnowledgeDocument document, KnowledgeRevision revision, CancellationToken ct)
    {
        var chunks = Build(document, revision);
        await Invalidate(db, document.Id, ct);
        db.KnowledgeChunks.AddRange(chunks);
    }

    public static Task<int> Invalidate(CommerceDbContext db, Guid documentId, CancellationToken ct) =>
        db.KnowledgeChunks.Where(x => x.DocumentId == documentId).ExecuteDeleteAsync(ct);

    public static string Excerpt(string value)
    {
        var end = Math.Min(value.Length, 500);
        if (end < value.Length && end > 0 && char.IsHighSurrogate(value[end - 1]) && char.IsLowSurrogate(value[end])) end--;
        return value[..end];
    }
}
