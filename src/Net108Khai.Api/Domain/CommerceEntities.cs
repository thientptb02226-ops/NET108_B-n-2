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

public sealed class CommerceOutboxEvent
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Type { get; set; }
    public Guid AggregateId { get; set; }
    public required string PayloadJson { get; set; }
    public DateTimeOffset OccurredAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? DispatchedAt { get; set; }
    public int Attempts { get; set; }
    public string? LastError { get; set; }
    public DateTimeOffset? NextAttemptAt { get; set; }
    public DateTimeOffset? DeadLetteredAt { get; set; }
}

public sealed class CommerceNotification
{
    public Guid EventId { get; set; }
    public required string UserId { get; set; }
    public Guid OrderId { get; set; }
    public required string Type { get; set; }
    public DateTimeOffset OccurredAt { get; set; }
    public DateTimeOffset? ReadAt { get; set; }
}

public sealed class KnowledgeDocument
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Title { get; set; }
    public required string Content { get; set; }
    public required string SourceUrl { get; set; }
    public string Locale { get; set; } = "vi-VN";
    public string Audience { get; set; } = "public";
    public string Status { get; set; } = "draft";
    public int Version { get; set; } = 1;
    public DateTimeOffset EffectiveFrom { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? EffectiveUntil { get; set; }
    public string? ApprovedByUserId { get; set; }
    public DateTimeOffset? ApprovedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class KnowledgeRevision
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid DocumentId { get; set; }
    public int Version { get; set; }
    public required string Action { get; set; }
    public required string SnapshotJson { get; set; }
    public string? ActorUserId { get; set; }
    public DateTimeOffset RecordedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class EmailCodeChallenge
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string UserId { get; set; }
    public required string Purpose { get; set; }
    public required string CodeHash { get; set; }
    public required string ProtectedSecret { get; set; }
    public required string ProtectedToken { get; set; }
    public int Attempts { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? ConsumedAt { get; set; }
}

public sealed class AiInvocation
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string TraceId { get; set; }
    public required string PromptVersion { get; set; }
    public required string Model { get; set; }
    public DateTimeOffset StartedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? CompletedAt { get; set; }
    public long? DurationMs { get; set; }
    public int? StatusCode { get; set; }
    public string? ErrorCode { get; set; }
    public string UsageStatus { get; set; } = "not_reported";
    public int? InputTokens { get; set; }
    public int? OutputTokens { get; set; }
    public int? TotalTokens { get; set; }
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
    public Guid? SellerId { get; set; }
    public string? WarehouseName { get; set; }
    public bool IsDemo { get; set; }
    public bool IsPublished { get; set; }
    public DateTimeOffset? DeletedAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public List<ProductVariant> Variants { get; set; } = [];
}

public sealed class ProductVariant
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ProductId { get; set; }
    public Product Product { get; set; } = null!;
    public Guid SellerId { get; set; }
    public required string Sku { get; set; }
    public required string Name { get; set; }
    public long PriceVnd { get; set; }
    public int Stock { get; set; }
    public bool TracksExpiry { get; set; }
    public bool IsActive { get; set; } = true;
    public List<ProductVariantAttribute> Attributes { get; set; } = [];
}

public sealed class ProductVariantAttribute
{
    public Guid VariantId { get; set; }
    public ProductVariant Variant { get; set; } = null!;
    public required string Key { get; set; }
    public required string Value { get; set; }
}

public sealed class ReadingSample
{
    public Guid ProductId { get; set; }
    public required string Slug { get; set; }
    public required string Title { get; set; }
    public required string Author { get; set; }
    public required string Source { get; set; }
    public required string RightsBasis { get; set; }
    public string Status { get; set; } = "draft";
    public string? ApprovedByUserId { get; set; }
    public DateTimeOffset? ApprovedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
    public List<ReadingChapter> Chapters { get; set; } = [];
}

public sealed class ReadingChapter
{
    public Guid ProductId { get; set; }
    public int Number { get; set; }
    public required string Title { get; set; }
    public required string Content { get; set; }
}

public sealed class InventoryMovement
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid VariantId { get; set; }
    public int Delta { get; set; }
    public required string Reason { get; set; }
    public string? ActorUserId { get; set; }
    public Guid? OrderId { get; set; }
    public Guid? StockDocumentId { get; set; }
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

public sealed class CheckoutQuote
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string UserId { get; set; }
    public Guid CartId { get; set; }
    public DateTimeOffset CartUpdatedAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset ExpiresAt { get; set; } = DateTimeOffset.UtcNow.AddMinutes(10);
    public required string AddressSelectionKey { get; set; }
    public required string RecipientName { get; set; }
    public required string Phone { get; set; }
    public required string AddressLine { get; set; }
    public string? Ward { get; set; }
    public required string District { get; set; }
    public required string City { get; set; }
    public long SubtotalVnd { get; set; }
    public long ShippingVnd { get; set; }
    public long TotalVnd { get; set; }
    public List<CheckoutQuoteLine> Lines { get; set; } = [];
    public List<CheckoutQuoteParcel> Parcels { get; set; } = [];
}

public sealed class CheckoutQuoteLine
{
    public Guid QuoteId { get; set; }
    public Guid VariantId { get; set; }
    public Guid SellerId { get; set; }
    public required string Sku { get; set; }
    public required string ProductName { get; set; }
    public required string VariantName { get; set; }
    public int Quantity { get; set; }
    public long UnitPriceVnd { get; set; }
}

public sealed class CheckoutQuoteParcel
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid QuoteId { get; set; }
    public Guid SellerId { get; set; }
    public Guid WarehouseId { get; set; }
    public int Quantity { get; set; }
    public long ShippingVnd { get; set; }
}

public sealed class CheckoutBatch
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string UserId { get; set; }
    public Guid QuoteId { get; set; }
    public required string IdempotencyKey { get; set; }
    public required string PaymentMethod { get; set; }
    public long TotalVnd { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public List<Order> Orders { get; set; } = [];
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
    public Guid? CheckoutBatchId { get; set; }
    public Guid? SellerId { get; set; }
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
    public List<Shipment> Shipments { get; set; } = [];
}

public sealed class Shipment
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OrderId { get; set; }
    public Guid WarehouseId { get; set; }
    public string Status { get; set; } = OrderStatuses.PendingPayment;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? DeliveredAt { get; set; }
    public List<ShipmentLine> Lines { get; set; } = [];
}

public sealed class ShipmentLine
{
    public Guid ShipmentId { get; set; }
    public Guid VariantId { get; set; }
    public int Quantity { get; set; }
}

public sealed class ReturnCase
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OrderId { get; set; }
    public required string UserId { get; set; }
    public required string Reason { get; set; }
    public string Status { get; set; } = "requested";
    public string? DecisionNote { get; set; }
    public string? DecidedByUserId { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? DecidedAt { get; set; }
    public List<ReturnLine> Lines { get; set; } = [];
}

public sealed class ReturnLine
{
    public Guid ReturnCaseId { get; set; }
    public Guid VariantId { get; set; }
    public int Quantity { get; set; }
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
