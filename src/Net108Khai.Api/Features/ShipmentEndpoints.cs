using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;
using Net108Khai.Api.Infrastructure;

namespace Net108Khai.Api.Features;

public static class ShipmentEndpoints
{
    public static void MapShipmentEndpoints(this WebApplication app)
    {
        app.MapGet("/api/v1/orders/{orderId:guid}/shipments", GetMine).RequireAuthorization();
        var admin = app.MapGroup("/api/v1/admin")
            .RequireAuthorization(policy => policy.RequireRole("Admin"));
        admin.MapGet("/orders/{orderId:guid}/shipments", GetAdmin);
        admin.MapPost("/shipments/{id:guid}/status", UpdateStatus);
    }

    internal static void CreateForOrder(CommerceDbContext db, Order order)
    {
        foreach (var group in db.OrderStockAllocations.Local.Where(x => x.OrderId == order.Id)
            .GroupBy(x => x.WarehouseId))
        {
            var shipment = new Shipment { OrderId = order.Id, WarehouseId = group.Key };
            foreach (var allocation in group)
                shipment.Lines.Add(new ShipmentLine { ShipmentId = shipment.Id,
                    VariantId = allocation.VariantId, Quantity = allocation.Quantity });
            order.Shipments.Add(shipment);
        }
    }

    private static async Task<IResult> GetMine(Guid orderId, ClaimsPrincipal principal,
        CommerceDbContext db, CancellationToken ct)
    {
        var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Results.Unauthorized();
        if (!await db.Orders.AnyAsync(x => x.Id == orderId && x.UserId == userId, ct))
            return Results.NotFound();
        return Results.Ok(new { items = await Read(db, orderId, ct) });
    }

    private static async Task<IResult> GetAdmin(Guid orderId, CommerceDbContext db, CancellationToken ct)
    {
        if (!await db.Orders.AnyAsync(x => x.Id == orderId, ct)) return Results.NotFound();
        return Results.Ok(new { items = await Read(db, orderId, ct) });
    }

    private static async Task<object[]> Read(CommerceDbContext db, Guid orderId, CancellationToken ct)
    {
        var shipments = await db.Shipments.AsNoTracking().AsSplitQuery().Include(x => x.Lines)
            .Where(x => x.OrderId == orderId).OrderBy(x => x.WarehouseId).ToListAsync(ct);
        return shipments.Select(x => (object)new
        {
            x.Id, x.OrderId, x.WarehouseId, x.Status, x.UpdatedAt, x.DeliveredAt,
            lines = x.Lines.OrderBy(y => y.VariantId).Select(y => new { y.VariantId, y.Quantity })
        }).ToArray();
    }

    private static async Task<IResult> UpdateStatus(Guid id, ShipmentStatusRequest request,
        ClaimsPrincipal principal, CommerceDbContext db, CancellationToken ct)
    {
        var expected = request.ToStatus switch
        {
            OrderStatuses.Preparing => OrderStatuses.PendingPayment,
            OrderStatuses.Shipping => OrderStatuses.Preparing,
            OrderStatuses.Delivered => OrderStatuses.Shipping,
            _ => null
        };
        if (expected is null) return Error(400, "invalid_status", "Choose preparing, shipping or delivered.");
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var orderId = await db.Shipments.AsNoTracking().Where(x => x.Id == id)
            .Select(x => (Guid?)x.OrderId).SingleOrDefaultAsync(ct);
        if (orderId is null) return Results.NotFound();
        var order = (await db.Orders.FromSqlInterpolated(
            $"SELECT * FROM [commerce].[Orders] WITH (UPDLOCK, HOLDLOCK) WHERE [Id] = {orderId.Value}")
            .ToListAsync(ct)).SingleOrDefault();
        if (order is null) return Results.NotFound();
        var shipment = await db.Shipments.SingleAsync(x => x.Id == id, ct);
        if (shipment.Status != expected || order.Status is OrderStatuses.Cancelled or OrderStatuses.Expired)
            return Error(409, "invalid_shipment_state", "Shipment cannot move to that milestone.");
        if (request.ToStatus == OrderStatuses.Shipping && order.DeliveryAddressLine is null)
            return Error(409, "missing_delivery_address", "Order has no delivery address.");
        var now = DateTimeOffset.UtcNow;
        shipment.Status = request.ToStatus;
        shipment.UpdatedAt = now;
        if (request.ToStatus == OrderStatuses.Delivered) shipment.DeliveredAt = now;
        var statuses = await db.Shipments.Where(x => x.OrderId == order.Id && x.Id != id)
            .Select(x => x.Status).ToListAsync(ct);
        statuses.Add(shipment.Status);
        var aggregate = statuses.All(x => x == OrderStatuses.Delivered) ? OrderStatuses.Delivered
            : statuses.Any(x => x is OrderStatuses.Shipping or OrderStatuses.Delivered) ? OrderStatuses.Shipping
            : statuses.All(x => x == OrderStatuses.Preparing) ? OrderStatuses.Preparing
            : OrderStatuses.PendingPayment;
        if (order.Status != aggregate)
        {
            db.OrderStatusEvents.Add(new OrderStatusEvent { OrderId = order.Id,
                FromStatus = order.Status, ToStatus = aggregate,
                ActorUserId = principal.FindFirstValue(ClaimTypes.NameIdentifier), OccurredAt = now });
            order.Status = aggregate;
            if (aggregate == OrderStatuses.Delivered) order.DeliveredAt = now;
        }
        CommerceOutbox.Record(db, "shipment_status_changed", shipment.Id, new
        {
            shipmentId = shipment.Id, orderId = order.Id, shipment.Status, orderStatus = order.Status
        });
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Results.Ok(new { shipment.Id, shipment.Status, shipment.UpdatedAt, shipment.DeliveredAt,
            orderId = order.Id, orderStatus = order.Status });
    }

    private static IResult Error(int status, string code, string detail) =>
        Results.Problem(statusCode: status, title: code, detail: detail);
}

public sealed record ShipmentStatusRequest(string ToStatus);
