using System.Security.Claims;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;
using Net108Khai.Api.Infrastructure;

namespace Net108Khai.Api.Features;

public static class CheckoutBatchEndpoints
{
    public static void MapCheckoutBatchEndpoints(this WebApplication app)
    {
        var batches = app.MapGroup("/api/v1/checkout-batches").RequireAuthorization();
        batches.MapPost("/", Create);
        batches.MapGet("/{id:guid}", Get);
    }

    private static async Task<IResult> Create(CheckoutBatchRequest request, HttpRequest http,
        ClaimsPrincipal principal, CommerceDbContext db, CancellationToken ct)
    {
        var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Results.Unauthorized();
        var key = http.Headers["Idempotency-Key"].ToString();
        if (string.IsNullOrWhiteSpace(key) || key.Length > 100 || request.QuoteId == Guid.Empty || request.Version != 1)
            return Error(400, "invalid_checkout", "Quote ID, version 1 and Idempotency-Key are required.");
        if (request.PaymentMethod is not
            (PaymentMethods.BankTransfer or PaymentMethods.CashOnDelivery or PaymentMethods.Card))
            return Error(400, "invalid_payment_method", "Choose bank_transfer, cash_on_delivery or card.");

        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var prior = await db.CheckoutBatches.AsNoTracking().Include(x => x.Orders)
            .SingleOrDefaultAsync(x => x.UserId == userId && x.IdempotencyKey == key, ct);
        if (prior is not null)
            return prior.QuoteId == request.QuoteId && prior.PaymentMethod == request.PaymentMethod
                ? Results.Ok(View(prior, true))
                : Error(409, "idempotency_conflict", "Idempotency-Key was used with different checkout details.");

        var quote = await db.CheckoutQuotes.AsNoTracking().AsSplitQuery()
            .Include(x => x.Lines).Include(x => x.Parcels)
            .SingleOrDefaultAsync(x => x.Id == request.QuoteId && x.UserId == userId, ct);
        if (quote is null) return Results.NotFound();
        var cart = await CommerceEndpoints.LockCart(db, quote.CartId, ct);
        if (cart is null || cart.UserId != userId) return Results.NotFound();
        // A competing request may have committed while this request waited for the cart lock.
        prior = await db.CheckoutBatches.AsNoTracking().Include(x => x.Orders)
            .SingleOrDefaultAsync(x => x.UserId == userId && x.IdempotencyKey == key, ct);
        if (prior is not null)
            return prior.QuoteId == request.QuoteId && prior.PaymentMethod == request.PaymentMethod
                ? Results.Ok(View(prior, true))
                : Error(409, "idempotency_conflict", "Idempotency-Key was used with different checkout details.");
        if (await db.CheckoutBatches.AnyAsync(x => x.QuoteId == quote.Id, ct))
            return Error(409, "quote_used", "This quote has already been placed with another key.");
        if (quote.ExpiresAt <= DateTimeOffset.UtcNow)
            return Error(409, "quote_expired", "Create a new quote before placing an order.");
        if (cart.UpdatedAt != quote.CartUpdatedAt)
            return Error(409, "quote_stale", "Cart changed; create a new quote.");
        var cartItems = await db.CartItems.AsNoTracking().Where(x => x.CartId == cart.Id)
            .ToDictionaryAsync(x => x.VariantId, x => x.Quantity, ct);
        if (cartItems.Count != quote.Lines.Count ||
            quote.Lines.Any(x => !cartItems.TryGetValue(x.VariantId, out var quantity) || quantity != x.Quantity))
            return Error(409, "quote_stale", "Cart changed; create a new quote.");

        var variants = new Dictionary<Guid, ProductVariant>();
        foreach (var line in quote.Lines.OrderBy(x => x.VariantId))
        {
            var locked = await db.Variants.FromSqlInterpolated(
                $"SELECT * FROM [commerce].[ProductVariants] WITH (UPDLOCK, HOLDLOCK, ROWLOCK) WHERE [Id] = {line.VariantId}").ToListAsync(ct);
            var variant = locked.SingleOrDefault();
            if (variant is null || !variant.IsActive || variant.PriceVnd != line.UnitPriceVnd || variant.Stock < line.Quantity ||
                variant.SellerId != line.SellerId)
                return Error(409, "quote_stale", "Price or stock changed; create a new quote.");
            variants.Add(line.VariantId, variant);
        }
        var productIds = variants.Values.Select(x => x.ProductId).Distinct().ToArray();
        var products = await db.Products.AsNoTracking().Where(x => productIds.Contains(x.Id))
            .ToDictionaryAsync(x => x.Id, ct);
        if (quote.Lines.Any(x => !products.TryGetValue(variants[x.VariantId].ProductId, out var product) ||
            !product.IsPublished || product.SellerId != x.SellerId))
            return Error(409, "quote_stale", "A product changed; create a new quote.");
        var variantIds = variants.Keys.ToArray();
        var balances = await (from balance in db.WarehouseStocks
            join warehouse in db.Warehouses on balance.WarehouseId equals warehouse.Id
            where variantIds.Contains(balance.VariantId) && warehouse.IsActive && balance.Quantity > 0
            select new { Stock = balance, warehouse.SellerId, warehouse.IsDefault, warehouse.Code }).ToListAsync(ct);
        var byVariant = balances.GroupBy(x => x.Stock.VariantId).ToDictionary(x => x.Key, x => x
            .OrderByDescending(y => y.IsDefault).ThenBy(y => y.Code).ToArray());
        var allocations = new List<(Guid VariantId, Guid SellerId, WarehouseStock Stock, int Quantity)>();
        var parcelQuantities = new Dictionary<Guid, int>();
        foreach (var line in quote.Lines.OrderBy(x => x.VariantId))
        {
            var remaining = line.Quantity;
            if (byVariant.TryGetValue(line.VariantId, out var choices))
                foreach (var choice in choices.Where(x => x.SellerId == line.SellerId))
                {
                    if (remaining == 0) break;
                    var taken = Math.Min(remaining, choice.Stock.Quantity);
                    allocations.Add((line.VariantId, line.SellerId, choice.Stock, taken));
                    parcelQuantities[choice.Stock.WarehouseId] = parcelQuantities.GetValueOrDefault(choice.Stock.WarehouseId) + taken;
                    remaining -= taken;
                }
            if (remaining != 0) return Error(409, "quote_stale", "Warehouse stock changed; create a new quote.");
        }
        if (quote.Parcels.Count != parcelQuantities.Count ||
            quote.Parcels.Any(x => !parcelQuantities.TryGetValue(x.WarehouseId, out var quantity) || quantity != x.Quantity))
            return Error(409, "quote_stale", "Delivery parcels changed; create a new quote.");

        var now = DateTimeOffset.UtcNow;
        // Lock waits can cross the quote deadline after the first validation.
        if (quote.ExpiresAt <= now)
            return Error(409, "quote_expired", "Create a new quote before placing an order.");
        var batch = new CheckoutBatch
        {
            UserId = userId, QuoteId = quote.Id, IdempotencyKey = key,
            PaymentMethod = request.PaymentMethod, TotalVnd = quote.TotalVnd, CreatedAt = now
        };
        var orders = new Dictionary<Guid, Order>();
        foreach (var line in quote.Lines.OrderBy(x => x.VariantId))
        {
            if (!orders.TryGetValue(line.SellerId, out var order))
            {
                order = new Order
                {
                    UserId = userId, CartId = cart.Id, CheckoutBatchId = batch.Id, SellerId = line.SellerId,
                    IdempotencyKey = $"{batch.Id:N}-{line.SellerId:N}", PaymentMethod = request.PaymentMethod,
                    AddressSelectionKey = quote.AddressSelectionKey, DeliveryRecipientName = quote.RecipientName,
                    DeliveryPhone = quote.Phone, DeliveryAddressLine = quote.AddressLine,
                    DeliveryWard = quote.Ward, DeliveryDistrict = quote.District, DeliveryCity = quote.City,
                    ExpiresAt = null, CreatedAt = now
                };
                orders.Add(line.SellerId, order);
                batch.Orders.Add(order);
            }
            order.Items.Add(new OrderItem
            {
                VariantId = line.VariantId, Sku = line.Sku, ProductName = line.ProductName,
                VariantName = line.VariantName, UnitPriceVnd = line.UnitPriceVnd, Quantity = line.Quantity
            });
            order.TotalVnd = checked(order.TotalVnd + line.UnitPriceVnd * line.Quantity);
            variants[line.VariantId].Stock -= line.Quantity;
            db.InventoryMovements.Add(new InventoryMovement
            {
                VariantId = line.VariantId, Delta = -line.Quantity, Reason = "order_placed",
                OrderId = order.Id, ActorUserId = userId
            });
        }
        foreach (var allocation in allocations)
        {
            var order = orders[allocation.SellerId];
            allocation.Stock.Quantity -= allocation.Quantity;
            db.OrderStockAllocations.Add(new OrderStockAllocation
            {
                OrderId = order.Id, VariantId = allocation.VariantId,
                WarehouseId = allocation.Stock.WarehouseId, Quantity = allocation.Quantity
            });
            db.WarehouseMovements.Add(new WarehouseMovement
            {
                WarehouseId = allocation.Stock.WarehouseId, VariantId = allocation.VariantId,
                Delta = -allocation.Quantity, Reason = "order_placed", OrderId = order.Id, ActorUserId = userId
            });
        }
        if (batch.Orders.Sum(x => x.TotalVnd) != quote.TotalVnd)
            return Error(409, "quote_stale", "Quote total changed; create a new quote.");
        foreach (var order in batch.Orders) ShipmentEndpoints.CreateForOrder(db, order);
        db.CheckoutBatches.Add(batch);
        foreach (var order in batch.Orders)
            CommerceOutbox.Record(db, "order_placed", order.Id, new
            {
                orderId = order.Id, order.CheckoutBatchId, order.SellerId, order.TotalVnd, order.PaymentMethod
            });
        db.CartItems.RemoveRange(await db.CartItems.Where(x => x.CartId == cart.Id).ToListAsync(ct));
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException ex) when (ex.InnerException is SqlException { Number: 2601 or 2627 })
        { return Error(409, "checkout_conflict", "Checkout conflicted with another request. Retry with the same key."); }
        await tx.CommitAsync(ct);
        return Results.Created($"/api/v1/checkout-batches/{batch.Id}", View(batch, false));
    }

    private static async Task<IResult> Get(Guid id, ClaimsPrincipal principal, CommerceDbContext db, CancellationToken ct)
    {
        var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Results.Unauthorized();
        var batch = await db.CheckoutBatches.AsNoTracking().Include(x => x.Orders)
            .SingleOrDefaultAsync(x => x.Id == id && x.UserId == userId, ct);
        return batch is null ? Results.NotFound() : Results.Ok(View(batch, false));
    }

    private static object View(CheckoutBatch batch, bool replayed) => new
    {
        batchId = batch.Id, batch.QuoteId, batch.PaymentMethod, paymentStatus = "unconfirmed",
        batch.TotalVnd, currency = "VND", batch.CreatedAt, replayed,
        orders = batch.Orders.OrderBy(x => x.SellerId).Select(x => new
        {
            x.Id, x.SellerId, x.Status, x.TotalVnd
        })
    };

    private static IResult Error(int status, string code, string detail) =>
        Results.Problem(statusCode: status, title: code, detail: detail);
}

public sealed record CheckoutBatchRequest(Guid QuoteId, int Version, string PaymentMethod);
