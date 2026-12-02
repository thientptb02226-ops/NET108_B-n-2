using System.Text.Json;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;

namespace Net108Khai.Api.Infrastructure;

public static class CommerceOutbox
{
    public static void Record(CommerceDbContext db, string type, Guid aggregateId, object payload)
    {
        db.CommerceOutboxEvents.Add(new CommerceOutboxEvent
        {
            Type = type, AggregateId = aggregateId,
            PayloadJson = JsonSerializer.Serialize(payload)
        });
    }
}
