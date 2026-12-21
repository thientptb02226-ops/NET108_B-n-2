namespace Net108Khai.Api.Domain;

public sealed class Advertisement
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Title { get; set; }
    public required string AdvertiserName { get; set; }
    public required string ContactInfo { get; set; }
    public required string Placement { get; set; }
    public required string ImageUrl { get; set; }
    public required string TargetUrl { get; set; }
    public DateTimeOffset StartsAt { get; set; }
    public DateTimeOffset EndsAt { get; set; }
    public long FeeVnd { get; set; }
    public bool Enabled { get; set; }
    public int Version { get; set; } = 1;
    public DateTimeOffset? DeletedAt { get; set; }
}
