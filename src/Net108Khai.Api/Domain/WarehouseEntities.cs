namespace Net108Khai.Api.Domain;

public sealed class Seller
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string Name { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class SellerApplication
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public required string UserId { get; set; }
    public required string SellerType { get; set; }
    public required string ShopName { get; set; }
    public required string ContactPhone { get; set; }
    public string Status { get; set; } = "pending";
    public Guid? SellerId { get; set; }
    public string? ReviewedByUserId { get; set; }
    public string? DecisionNote { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? ReviewedAt { get; set; }
}

public sealed class SellerMembership
{
    public Guid SellerId { get; set; }
    public required string UserId { get; set; }
    public required string Role { get; set; }
    public DateTimeOffset GrantedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class Warehouse
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid SellerId { get; set; }
    public Seller Seller { get; set; } = null!;
    public required string Code { get; set; }
    public required string Name { get; set; }
    public bool IsDefault { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class WarehouseSupplier
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid SellerId { get; set; }
    public Seller Seller { get; set; } = null!;
    public required string Code { get; set; }
    public required string Name { get; set; }
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class WarehouseUserGrant
{
    public Guid WarehouseId { get; set; }
    public Warehouse Warehouse { get; set; } = null!;
    public required string UserId { get; set; }
    public DateTimeOffset GrantedAt { get; set; } = DateTimeOffset.UtcNow;
    public required string GrantedByUserId { get; set; }
}

public sealed class WarehouseStock
{
    public Guid WarehouseId { get; set; }
    public Warehouse Warehouse { get; set; } = null!;
    public Guid VariantId { get; set; }
    public ProductVariant Variant { get; set; } = null!;
    public int Quantity { get; set; }
}

public sealed class WarehouseMovement
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WarehouseId { get; set; }
    public Guid VariantId { get; set; }
    public int Delta { get; set; }
    public required string Reason { get; set; }
    public Guid? OrderId { get; set; }
    public Guid? StockDocumentId { get; set; }
    public Guid? WarehouseTransferId { get; set; }
    public string? ActorUserId { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class WarehouseTransfer
{
    public Guid Id { get; set; }
    public Guid VariantId { get; set; }
    public Guid FromWarehouseId { get; set; }
    public Guid ToWarehouseId { get; set; }
    public int Quantity { get; set; }
    public int GlobalStock { get; set; }
    public required string Reason { get; set; }
    public required string ActorUserId { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class StockDocument
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WarehouseId { get; set; }
    public Warehouse Warehouse { get; set; } = null!;
    public Guid? SupplierId { get; set; }
    public required string Type { get; set; }
    public string Status { get; set; } = "draft";
    public required string Reason { get; set; }
    public required string CreatedByUserId { get; set; }
    public string? PostedByUserId { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? PostedAt { get; set; }
    public DateTimeOffset? CancelledAt { get; set; }
    public List<StockDocumentLine> Lines { get; set; } = [];
}

public sealed class StockDocumentLine
{
    public Guid DocumentId { get; set; }
    public StockDocument Document { get; set; } = null!;
    public Guid VariantId { get; set; }
    public required string Sku { get; set; }
    public int Quantity { get; set; }
    public string? LotCode { get; set; }
    public DateTimeOffset? ExpiresAt { get; set; }
    public Guid? LotId { get; set; }
}

public sealed class StockLot
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WarehouseId { get; set; }
    public Guid VariantId { get; set; }
    public required string Code { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
    public int Quantity { get; set; }
    public DateTimeOffset ReceivedAt { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class StockLotMovement
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid LotId { get; set; }
    public Guid WarehouseMovementId { get; set; }
    public int Delta { get; set; }
}

public sealed class OrderLotAllocation
{
    public Guid OrderId { get; set; }
    public Guid LotId { get; set; }
    public int Quantity { get; set; }
}

public sealed class OrderStockAllocation
{
    public Guid OrderId { get; set; }
    public Guid VariantId { get; set; }
    public Guid WarehouseId { get; set; }
    public int Quantity { get; set; }
}
