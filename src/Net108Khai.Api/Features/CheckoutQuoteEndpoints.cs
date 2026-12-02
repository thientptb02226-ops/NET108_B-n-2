using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Data;
using Net108Khai.Api.Domain;

namespace Net108Khai.Api.Features;

public static class CheckoutQuoteEndpoints
{
    public static void MapCheckoutQuoteEndpoints(this WebApplication app)
    {
        var quotes = app.MapGroup("/api/v1/checkout-quotes").RequireAuthorization();
        quotes.MapPost("/", Create);
        quotes.MapGet("/{id:guid}", Get);
    }

    private static async Task<IResult> Create(CheckoutQuoteRequest request, ClaimsPrincipal principal,
        CommerceDbContext db, CancellationToken ct)
    {
        var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Results.Unauthorized();
        if (request.CartId == Guid.Empty || (request.AddressId is null) == (request.DeliveryAddress is null))
            return Error(400, "invalid_quote", "Choose a cart and exactly one delivery address.");
        if (request.AddressId == Guid.Empty) return Error(400, "invalid_address", "Address ID is invalid.");

        AddressRequest address;
        string addressKey;
        if (request.AddressId is { } addressId)
        {
            var saved = await db.CustomerAddresses.AsNoTracking()
                .SingleOrDefaultAsync(x => x.Id == addressId && x.UserId == userId, ct);
            if (saved is null) return Results.NotFound();
            address = new AddressRequest(saved.RecipientName, saved.Phone, saved.AddressLine,
                saved.Ward, saved.District, saved.City, saved.IsDefault);
            addressKey = $"saved:{addressId:D}";
        }
        else
        {
            address = request.DeliveryAddress!;
            if (AddressEndpoints.Validate(address) is { } error) return Error(400, "invalid_address", error);
            addressKey = "inline:" + Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new
            {
                recipientName = address.RecipientName!.Trim(), phone = AddressEndpoints.NormalizePhone(address.Phone!),
                addressLine = address.AddressLine!.Trim(), ward = address.Ward?.Trim() ?? "",
                district = address.District!.Trim(), city = address.City!.Trim()
            }))));
        }

        var cart = await db.Carts.AsNoTracking().AsSplitQuery()
            .Include(x => x.Items).ThenInclude(x => x.Variant).ThenInclude(x => x.Product)
            .SingleOrDefaultAsync(x => x.Id == request.CartId && x.UserId == userId, ct);
        if (cart is null) return Results.NotFound();
        if (cart.Items.Count == 0) return Error(400, "empty_cart", "Cart is empty.");
        var variantIds = cart.Items.Select(x => x.VariantId).ToArray();
        var stock = await (from balance in db.WarehouseStocks.AsNoTracking()
            join warehouse in db.Warehouses.AsNoTracking() on balance.WarehouseId equals warehouse.Id
            where variantIds.Contains(balance.VariantId) && warehouse.IsActive && balance.Quantity > 0
            select new { balance.VariantId, balance.Quantity, warehouse.Id, warehouse.SellerId,
                warehouse.IsDefault, warehouse.Code }).ToListAsync(ct);
        var byVariant = stock.GroupBy(x => x.VariantId).ToDictionary(x => x.Key, x => x
            .OrderByDescending(y => y.IsDefault).ThenBy(y => y.Code).ToArray());

        var now = DateTimeOffset.UtcNow;
        var quote = new CheckoutQuote
        {
            UserId = userId, CartId = cart.Id, CartUpdatedAt = cart.UpdatedAt,
            CreatedAt = now, ExpiresAt = now.AddMinutes(10), AddressSelectionKey = addressKey,
            RecipientName = address.RecipientName!.Trim(), Phone = AddressEndpoints.NormalizePhone(address.Phone!),
            AddressLine = address.AddressLine!.Trim(), Ward = string.IsNullOrWhiteSpace(address.Ward) ? null : address.Ward.Trim(),
            District = address.District!.Trim(), City = address.City!.Trim()
        };
        var parcels = new Dictionary<Guid, CheckoutQuoteParcel>();
        foreach (var item in cart.Items.OrderBy(x => x.VariantId))
        {
            var variant = item.Variant;
            var product = variant.Product;
            if (!variant.IsActive || !product.IsPublished || variant.Stock < item.Quantity || product.SellerId is null)
                return Error(409, "unavailable_product", "A cart item is unavailable or lacks stock.");
            var remaining = item.Quantity;
            if (byVariant.TryGetValue(item.VariantId, out var balances))
                foreach (var balance in balances.Where(x => x.SellerId == product.SellerId))
                {
                    if (remaining == 0) break;
                    var taken = Math.Min(remaining, balance.Quantity);
                    if (!parcels.TryGetValue(balance.Id, out var parcel))
                        parcels[balance.Id] = parcel = new CheckoutQuoteParcel
                        {
                            QuoteId = quote.Id, SellerId = balance.SellerId, WarehouseId = balance.Id
                        };
                    parcel.Quantity += taken;
                    remaining -= taken;
                }
            if (remaining != 0) return Error(409, "warehouse_stock_mismatch", "Warehouse balances do not cover the cart.");
            quote.Lines.Add(new CheckoutQuoteLine
            {
                QuoteId = quote.Id, VariantId = variant.Id, SellerId = product.SellerId.Value,
                Sku = variant.Sku, ProductName = product.Name, VariantName = variant.Name,
                Quantity = item.Quantity, UnitPriceVnd = variant.PriceVnd
            });
            quote.SubtotalVnd = checked(quote.SubtotalVnd + variant.PriceVnd * item.Quantity);
        }
        quote.Parcels.AddRange(parcels.Values);
        quote.TotalVnd = quote.SubtotalVnd;
        db.CheckoutQuotes.Add(quote);
        await db.SaveChangesAsync(ct);
        return Results.Created($"/api/v1/checkout-quotes/{quote.Id}", View(quote));
    }

    private static async Task<IResult> Get(Guid id, ClaimsPrincipal principal, CommerceDbContext db, CancellationToken ct)
    {
        var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (userId is null) return Results.Unauthorized();
        var quote = await db.CheckoutQuotes.AsNoTracking().AsSplitQuery()
            .Include(x => x.Lines).Include(x => x.Parcels)
            .SingleOrDefaultAsync(x => x.Id == id && x.UserId == userId, ct);
        if (quote is null) return Results.NotFound();
        if (await db.CheckoutBatches.AnyAsync(x => x.QuoteId == quote.Id, ct))
            return Error(409, "quote_used", "This quote has already been placed.");
        if (quote.ExpiresAt <= DateTimeOffset.UtcNow)
            return Error(409, "quote_expired", "Create a new quote before placing an order.");
        var cartVersion = await db.Carts.AsNoTracking().Where(x => x.Id == quote.CartId && x.UserId == userId)
            .Select(x => (DateTimeOffset?)x.UpdatedAt).SingleOrDefaultAsync(ct);
        if (cartVersion != quote.CartUpdatedAt)
            return Error(409, "quote_stale", "Cart changed; create a new quote.");
        var variantIds = quote.Lines.Select(x => x.VariantId).ToArray();
        var current = await db.Variants.AsNoTracking().Where(x => variantIds.Contains(x.Id))
            .Select(x => new { x.Id, x.PriceVnd, x.Stock, x.IsActive, x.Product.IsPublished })
            .ToDictionaryAsync(x => x.Id, ct);
        if (quote.Lines.Any(x => !current.TryGetValue(x.VariantId, out var variant) ||
            !variant.IsActive || !variant.IsPublished || variant.PriceVnd != x.UnitPriceVnd || variant.Stock < x.Quantity))
            return Error(409, "quote_stale", "Price or stock changed; create a new quote.");
        return Results.Ok(View(quote));
    }

    private static object View(CheckoutQuote quote) => new
    {
        quoteId = quote.Id, version = 1, quote.ExpiresAt, currency = "VND", taxIncluded = true,
        quote.SubtotalVnd, quote.ShippingVnd, quote.TotalVnd, canCheckout = true,
        unavailableReasons = Array.Empty<string>(),
        lines = quote.Lines.OrderBy(x => x.Sku).Select(x => new
        {
            x.VariantId, x.SellerId, x.Sku, x.ProductName, x.VariantName, x.Quantity, x.UnitPriceVnd
        }),
        parcels = quote.Parcels.OrderBy(x => x.SellerId).ThenBy(x => x.WarehouseId).Select(x => new
        {
            x.SellerId, x.WarehouseId, x.Quantity, x.ShippingVnd
        })
    };

    private static IResult Error(int status, string code, string detail) =>
        Results.Problem(statusCode: status, title: code, detail: detail);
}

public sealed record CheckoutQuoteRequest(Guid CartId, Guid? AddressId, AddressRequest? DeliveryAddress);
