using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Net108Khai.Api.Domain;
using Net108Khai.Api.Infrastructure;

void Check(bool condition, string message) { if (!condition) throw new Exception(message); }
var document = new KnowledgeDocument { Title = "Chính sách đổi trả", Content = string.Concat(Enumerable.Repeat("Đổi trả sách 📚 cần giữ nguyên hóa đơn.\n", 150)),
    SourceUrl = "https://example.test/policy", Status = "approved", ApprovedAt = DateTimeOffset.UtcNow };
KnowledgeRevision Snapshot() => new() { DocumentId = document.Id, Version = document.Version, Action = "approved",
    SnapshotJson = JsonSerializer.Serialize(document, new JsonSerializerOptions(JsonSerializerDefaults.Web)) };
var revision = Snapshot();
var rows = KnowledgeIndex.Build(document, revision);
Check(rows.Count > 1 && rows.Count < 40, "Chunking was not bounded.");
var boundaries = StringInfo.ParseCombiningCharacters(document.Content).Append(document.Content.Length).ToHashSet();
var covered = new bool[document.Content.Length];
foreach (var row in rows)
{
    Check(row.Text == document.Content.Substring(row.StartOffset, row.Text.Length), "Chunk text lost source offsets.");
    Check(boundaries.Contains(row.StartOffset) && boundaries.Contains(row.StartOffset + row.Text.Length), "Chunk split a Unicode text element.");
    Check(row.TextHash == Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(row.Text))), "Chunk content hash differs.");
    Check(row.Terms.Select(x => x.Term).Distinct(StringComparer.Ordinal).Count() == row.Terms.Count && row.Terms.All(x => x.ChunkId == row.Id), "Terms are not unique/bound to their chunk.");
    Array.Fill(covered, true, row.StartOffset, row.Text.Length);
}
Check(covered.All(x => x), "Chunk overlap left a source gap.");
Check(rows.Select(x => x.Ordinal).SequenceEqual(Enumerable.Range(1, rows.Count)), "Chunk ordinals are unstable.");
var rebuilt = KnowledgeIndex.Build(document, revision);
Check(rows.Select(x => (x.Ordinal, x.StartOffset, x.TextHash)).SequenceEqual(rebuilt.Select(x => (x.Ordinal, x.StartOffset, x.TextHash))), "Reindex changed deterministic chunk boundaries.");
Check(KnowledgeIndex.Tokenize("ĐỔI đổi đổi").SequenceEqual(new[] { "ĐỔI" }), "Vietnamese case/canonical forms differ.");
Check(KnowledgeIndex.Tokenize(new string('x', 81)).Length == 0 && KnowledgeIndex.Tokenize("%[]' OR 1=1").SequenceEqual(new[] { "OR", "1" }), "Token length/literal punctuation rules differ.");
var excerpt = KnowledgeIndex.Excerpt(new string('a', 499) + "📚tail");
Check(excerpt.Length == 499 && !char.IsHighSurrogate(excerpt[^1]), "Excerpt cut a surrogate pair.");
foreach (var bad in new[] { "draft", "withdrawn" })
{
    document.Status = bad; var rejected = false;
    try { KnowledgeIndex.Build(document, revision); } catch (InvalidOperationException) { rejected = true; }
    Check(rejected, "Unapproved source was indexed.");
}
document.Status = "approved"; document.Content += "tampered";
Check(!KnowledgeIndex.MatchesSnapshot(document, revision), "Snapshot/content drift was accepted.");
var mismatched = false;
try { KnowledgeIndex.Build(document, revision); } catch (InvalidOperationException) { mismatched = true; }
Check(mismatched, "Old approval indexed changed content.");
document.Content = "a" + new string('\u0301', 999) + " end"; revision = Snapshot();
rows = KnowledgeIndex.Build(document, revision);
Check(rows.Count >= 1 && rows[0].Text.Length >= 1000, "A long Unicode element was split or caused no progress.");
Console.WriteLine("PASS: knowledge chunks cover exact source text with deterministic overlap/Unicode boundaries/hashes, bounded normalized tokens, safe excerpts and approval/snapshot drift guards");
