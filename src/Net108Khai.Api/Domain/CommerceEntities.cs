using Microsoft.AspNetCore.Identity;

namespace Net108Khai.Api.Domain;

public sealed class CommerceUser : IdentityUser;

public sealed class AdminAuditEvent
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string ActorUserId { get; set; }
    public required string TargetUserId { get; set; }
    public required string Action { get; set; }
    public required string Detail { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class ExternalLoginTicket
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string CodeHash { get; set; }
    public required string UserId { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? RedeemedAt { get; set; }
}

public sealed class CustomerAddress
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string UserId { get; set; }
    public required string RecipientName { get; set; }
    public required string Phone { get; set; }
    public required string AddressLine { get; set; }
    public string? Ward { get; set; }
    public required string District { get; set; }
    public required string City { get; set; }
    public bool IsDefault { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class Product
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Name { get; set; }
    public required string Description { get; set; }
    public string? Category { get; set; }
    public string? ImageUrl { get; set; }
    public string? Model3dUrl { get; set; }
    public string? SellerName { get; set; }
    public string? WarehouseName { get; set; }
    public bool IsDemo { get; set; }
    public bool IsPublished { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public List<ProductVariant> Variants { get; set; } = [];
}

public sealed class ProductVariant
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ProductId { get; set; }
    public Product Product { get; set; } = null!;
    public required string Sku { get; set; }
    public required string Name { get; set; }
    public long PriceVnd { get; set; }
    public int Stock { get; set; }
    public bool IsActive { get; set; } = true;
}

public sealed class InventoryMovement
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid VariantId { get; set; }
    public int Delta { get; set; }
    public required string Reason { get; set; }
    public string? ActorUserId { get; set; }
    public Guid? OrderId { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class Cart
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string UserId { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
    public List<CartItem> Items { get; set; } = [];
}

public sealed class CartItem
{
    public Guid CartId { get; set; }
    public Cart Cart { get; set; } = null!;
    public Guid VariantId { get; set; }
    public ProductVariant Variant { get; set; } = null!;
    public int Quantity { get; set; }
}

public static class OrderStatuses
{
    public const string PendingPayment = "pending_payment";
    public const string Preparing = "preparing";
    public const string Shipping = "shipping";
    public const string Delivered = "delivered";
    public const string Cancelled = "cancelled";
    public const string Expired = "expired";
}

public static class PaymentMethods
{
    public const string BankTransfer = "bank_transfer";
    public const string CashOnDelivery = "cash_on_delivery";
    public const string Card = "card";
}

public sealed class Order
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string UserId { get; set; }
    public Guid CartId { get; set; }
    public required string IdempotencyKey { get; set; }
    public string? PaymentMethod { get; set; }
    public string? AddressSelectionKey { get; set; }
    public string? DeliveryRecipientName { get; set; }
    public string? DeliveryPhone { get; set; }
    public string? DeliveryAddressLine { get; set; }
    public string? DeliveryWard { get; set; }
    public string? DeliveryDistrict { get; set; }
    public string? DeliveryCity { get; set; }
    public long TotalVnd { get; set; }
    public string Status { get; set; } = OrderStatuses.PendingPayment;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? ExpiresAt { get; set; }
    public DateTimeOffset? DeliveredAt { get; set; }
    public List<OrderItem> Items { get; set; } = [];
    public List<OrderStatusEvent> StatusEvents { get; set; } = [];
}

public sealed class OrderStatusEvent
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public string? FromStatus { get; set; }
    public required string ToStatus { get; set; }
    public string? ActorUserId { get; set; }
    public DateTimeOffset OccurredAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class OrderItem
{
    public Guid OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public Guid VariantId { get; set; }
    public required string Sku { get; set; }
    public required string ProductName { get; set; }
    public required string VariantName { get; set; }
    public long UnitPriceVnd { get; set; }
    public int Quantity { get; set; }
}
