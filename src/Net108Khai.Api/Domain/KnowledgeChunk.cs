namespace Net108Khai.Api.Domain;

public sealed class KnowledgeChunk
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid DocumentId { get; set; }
    public Guid RevisionId { get; set; }
    public int Version { get; set; }
    public int Ordinal { get; set; }
    public int StartOffset { get; set; }
    public required string Text { get; set; }
    public required string TextHash { get; set; }
    public string PipelineVersion { get; set; } = "lexical-v1";
    public DateTimeOffset IndexedAt { get; set; } = DateTimeOffset.UtcNow;
    public ICollection<KnowledgeChunkTerm> Terms { get; set; } = [];
}

public sealed class KnowledgeChunkTerm
{
    public Guid ChunkId { get; set; }
    public required string Term { get; set; }
}
