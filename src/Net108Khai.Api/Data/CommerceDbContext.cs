using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Net108Khai.Api.Domain;

namespace Net108Khai.Api.Data;

public sealed class CommerceDbContext(DbContextOptions<CommerceDbContext> options) : IdentityDbContext<CommerceUser>(options)
{
    public DbSet<Product> Products => Set<Product>();
    public DbSet<AiInvocation> AiInvocations => Set<AiInvocation>();
    public DbSet<EmailCodeChallenge> EmailCodeChallenges => Set<EmailCodeChallenge>();
    public DbSet<StockDocument> StockDocuments => Set<StockDocument>();
    public DbSet<KnowledgeRevision> KnowledgeRevisions => Set<KnowledgeRevision>();
    public DbSet<KnowledgeChunk> KnowledgeChunks => Set<KnowledgeChunk>();
    public DbSet<Advertisement> Advertisements => Set<Advertisement>();
    public DbSet<KnowledgeChunkTerm> KnowledgeChunkTerms => Set<KnowledgeChunkTerm>();
    public DbSet<ProductVariantAttribute> ProductVariantAttributes => Set<ProductVariantAttribute>();
    public DbSet<Seller> Sellers => Set<Seller>();
    public DbSet<SellerApplication> SellerApplications => Set<SellerApplication>();
    public DbSet<SellerMembership> SellerMemberships => Set<SellerMembership>();
    public DbSet<Warehouse> Warehouses => Set<Warehouse>();
    public DbSet<WarehouseSupplier> WarehouseSuppliers => Set<WarehouseSupplier>();
    public DbSet<WarehouseUserGrant> WarehouseUserGrants => Set<WarehouseUserGrant>();
    public DbSet<WarehouseStock> WarehouseStocks => Set<WarehouseStock>();
    public DbSet<WarehouseMovement> WarehouseMovements => Set<WarehouseMovement>();
    public DbSet<WarehouseTransfer> WarehouseTransfers => Set<WarehouseTransfer>();
    public DbSet<StockLot> StockLots => Set<StockLot>();
    public DbSet<StockLotMovement> StockLotMovements => Set<StockLotMovement>();
    public DbSet<OrderLotAllocation> OrderLotAllocations => Set<OrderLotAllocation>();
    public DbSet<OrderStockAllocation> OrderStockAllocations => Set<OrderStockAllocation>();
    public DbSet<ExternalLoginTicket> ExternalLoginTickets => Set<ExternalLoginTicket>();
    public DbSet<CustomerAddress> CustomerAddresses => Set<CustomerAddress>();
    public DbSet<ProductVariant> Variants => Set<ProductVariant>();
    public DbSet<ReadingSample> ReadingSamples => Set<ReadingSample>();
    public DbSet<InventoryMovement> InventoryMovements => Set<InventoryMovement>();
    public DbSet<AdminAuditEvent> AdminAuditEvents => Set<AdminAuditEvent>();
    public DbSet<CommerceOutboxEvent> CommerceOutboxEvents => Set<CommerceOutboxEvent>();
    public DbSet<CommerceNotification> CommerceNotifications => Set<CommerceNotification>();
    public DbSet<KnowledgeDocument> KnowledgeDocuments => Set<KnowledgeDocument>();
    public DbSet<Cart> Carts => Set<Cart>();
    public DbSet<CartItem> CartItems => Set<CartItem>();
    public DbSet<CheckoutQuote> CheckoutQuotes => Set<CheckoutQuote>();
    public DbSet<CheckoutBatch> CheckoutBatches => Set<CheckoutBatch>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<Shipment> Shipments => Set<Shipment>();
    public DbSet<ReturnCase> ReturnCases => Set<ReturnCase>();
    public DbSet<OrderStatusEvent> OrderStatusEvents => Set<OrderStatusEvent>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        base.OnModelCreating(model);
        model.HasDefaultSchema("commerce");
        model.Entity<Advertisement>(b =>
        {
            b.ToTable("Advertisements", t =>
            {
                t.HasCheckConstraint("CK_Advertisements_Placement", "[Placement] IN ('left','right')");
                t.HasCheckConstraint("CK_Advertisements_Values", "[EndsAt]>[StartsAt] AND [FeeVnd]>=0 AND [Version]>0");
            });
            b.HasKey(x => x.Id);
            b.Property(x => x.Title).HasMaxLength(200).IsRequired();
            b.Property(x => x.AdvertiserName).HasMaxLength(200).IsRequired();
            b.Property(x => x.ContactInfo).HasMaxLength(500).IsRequired();
            b.Property(x => x.Placement).HasMaxLength(10).IsRequired();
            b.Property(x => x.ImageUrl).HasMaxLength(500).IsRequired();
            b.Property(x => x.TargetUrl).HasMaxLength(500).IsRequired();
            b.Property(x => x.Version).IsConcurrencyToken();
            b.HasIndex(x => new { x.Placement, x.StartsAt, x.EndsAt });
        });
        model.Entity<CommerceUser>().Property(x => x.Id).HasMaxLength(128);
        model.Entity<IdentityRole>().Property(x => x.Id).HasMaxLength(128);
        model.Entity<IdentityUserLogin<string>>().Property(x => x.LoginProvider).HasMaxLength(128);
        model.Entity<IdentityUserLogin<string>>().Property(x => x.ProviderKey).HasMaxLength(128);
        model.Entity<IdentityUserToken<string>>().Property(x => x.LoginProvider).HasMaxLength(128);
        model.Entity<IdentityUserToken<string>>().Property(x => x.Name).HasMaxLength(128);
        model.Entity<CommerceUser>().HasIndex(x => x.NormalizedEmail).IsUnique().HasDatabaseName("EmailIndex");

        model.Entity<SellerApplication>(b =>
        {
            b.ToTable("SellerApplications");
            b.HasKey(x => x.Id);
            b.Property(x => x.UserId).HasMaxLength(128).IsRequired();
            b.Property(x => x.SellerType).HasMaxLength(20).IsRequired();
            b.Property(x => x.ShopName).HasMaxLength(150).IsRequired();
            b.Property(x => x.ContactPhone).HasMaxLength(16).IsRequired();
            b.Property(x => x.Status).HasMaxLength(20).IsRequired();
            b.Property(x => x.ReviewedByUserId).HasMaxLength(128);
            b.Property(x => x.DecisionNote).HasMaxLength(500);
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.ReviewedByUserId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<Seller>().WithMany().HasForeignKey(x => x.SellerId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => x.UserId).IsUnique().HasFilter("[Status] = 'pending'");
            b.HasIndex(x => new { x.Status, x.CreatedAt });
        });
        model.Entity<SellerMembership>(b =>
        {
            b.ToTable("SellerMemberships");
            b.HasKey(x => new { x.SellerId, x.UserId });
            b.Property(x => x.UserId).HasMaxLength(128).IsRequired();
            b.Property(x => x.Role).HasMaxLength(30).IsRequired();
            b.HasOne<Seller>().WithMany().HasForeignKey(x => x.SellerId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => x.UserId);
        });

        model.Entity<ExternalLoginTicket>(b =>
        {
            b.ToTable("ExternalLoginTickets");
            b.HasKey(x => x.Id);
            b.Property(x => x.CodeHash).HasMaxLength(64).IsRequired();
            b.Property(x => x.UserId).IsRequired();
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
            b.HasIndex(x => x.CodeHash).IsUnique();
            b.HasIndex(x => x.ExpiresAt);
        });

        model.Entity<CommerceOutboxEvent>(b =>
        {
            b.ToTable("CommerceOutboxEvents", t => t.HasCheckConstraint("CK_CommerceOutboxEvents_Attempts", "[Attempts] >= 0"));
            b.HasKey(x => x.Id);
            b.Property(x => x.Type).HasMaxLength(64).IsRequired();
            b.Property(x => x.PayloadJson).HasMaxLength(4000).IsRequired();
            b.Property(x => x.LastError).HasMaxLength(500);
            b.HasIndex(x => new { x.DispatchedAt, x.OccurredAt });
            b.HasIndex(x => new { x.DispatchedAt, x.DeadLetteredAt, x.NextAttemptAt, x.OccurredAt });
            b.HasIndex(x => new { x.AggregateId, x.Type });
        });

        model.Entity<CommerceNotification>(b =>
        {
            b.ToTable("CommerceNotifications");
            b.HasKey(x => x.EventId);
            b.Property(x => x.UserId).HasMaxLength(128).IsRequired();
            b.Property(x => x.Type).HasMaxLength(64).IsRequired();
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<Order>().WithMany().HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<CommerceOutboxEvent>().WithMany().HasForeignKey(x => x.EventId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.UserId, x.OccurredAt });
            b.HasIndex(x => new { x.UserId, x.ReadAt });
        });

        model.Entity<KnowledgeDocument>(b =>
        {
            b.ToTable("KnowledgeDocuments", t => t.HasCheckConstraint("CK_KnowledgeDocuments_Version", "[Version] > 0"));
            b.HasKey(x => x.Id);
            b.Property(x => x.Title).HasMaxLength(200).IsRequired();
            b.Property(x => x.Content).HasMaxLength(20000).IsRequired();
            b.Property(x => x.SourceUrl).HasMaxLength(500).IsRequired();
            b.Property(x => x.Locale).HasMaxLength(10).IsRequired();
            b.Property(x => x.Audience).HasMaxLength(20).IsRequired();
            b.Property(x => x.Status).HasMaxLength(20).IsRequired();
            b.Property(x => x.ApprovedByUserId).HasMaxLength(128);
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.ApprovedByUserId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.Status, x.Audience, x.Locale, x.EffectiveFrom });
        });

        model.Entity<KnowledgeRevision>(b =>
        {
            b.ToTable("KnowledgeRevisions", t => t.HasCheckConstraint("CK_KnowledgeRevisions_Json", "ISJSON([SnapshotJson]) = 1"));
            b.HasKey(x => x.Id);
            b.HasAlternateKey(x => new { x.Id, x.DocumentId, x.Version });
            b.Property(x => x.Action).HasMaxLength(20).IsRequired();
            b.Property(x => x.SnapshotJson).IsRequired();
            b.Property(x => x.ActorUserId).HasMaxLength(128);
            b.HasOne<KnowledgeDocument>().WithMany().HasForeignKey(x => x.DocumentId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.ActorUserId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.DocumentId, x.RecordedAt, x.Id });
        });
        model.Entity<KnowledgeChunk>(b =>
        {
            b.ToTable("KnowledgeChunks", t =>
            {
                t.HasCheckConstraint("CK_KnowledgeChunks_Position", "[Ordinal]>0 AND [StartOffset]>=0 AND DATALENGTH([Text])>0");
            });
            b.HasKey(x => x.Id);
            b.Property(x => x.Text).HasMaxLength(20000).IsRequired();
            b.Property(x => x.TextHash).HasMaxLength(64).IsFixedLength().IsRequired();
            b.Property(x => x.PipelineVersion).HasMaxLength(30).IsRequired();
            b.HasOne<KnowledgeDocument>().WithMany().HasForeignKey(x => x.DocumentId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<KnowledgeRevision>().WithMany().HasForeignKey(x => new { x.RevisionId, x.DocumentId, x.Version })
                .HasPrincipalKey(x => new { x.Id, x.DocumentId, x.Version }).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.DocumentId, x.Version, x.Ordinal }).IsUnique();
            b.HasMany(x => x.Terms).WithOne().HasForeignKey(x => x.ChunkId).OnDelete(DeleteBehavior.Cascade);
        });
        model.Entity<KnowledgeChunkTerm>(b =>
        {
            b.ToTable("KnowledgeChunkTerms"); b.HasKey(x => new { x.ChunkId, x.Term });
            b.Property(x => x.Term).HasMaxLength(80).UseCollation("Latin1_General_100_BIN2");
            b.HasIndex(x => new { x.Term, x.ChunkId });
        });

        model.Entity<EmailCodeChallenge>(b =>
        {
            b.ToTable("EmailCodeChallenges", t => t.HasCheckConstraint("CK_EmailCodeChallenges_Attempts", "[Attempts] BETWEEN 0 AND 5"));
            b.HasKey(x => x.Id);
            b.Property(x => x.UserId).HasMaxLength(128).IsRequired();
            b.Property(x => x.Purpose).HasMaxLength(30).IsRequired();
            b.Property(x => x.CodeHash).HasMaxLength(64).IsRequired();
            b.Property(x => x.ProtectedSecret).HasMaxLength(4000).IsRequired();
            b.Property(x => x.ProtectedToken).HasMaxLength(4000).IsRequired();
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.UserId, x.Purpose }).IsUnique().HasFilter("[ConsumedAt] IS NULL");
            b.HasIndex(x => x.ExpiresAt);
        });

        model.Entity<AiInvocation>(b =>
        {
            b.ToTable("AiInvocations", t =>
            {
                t.HasCheckConstraint("CK_AiInvocations_Tokens", "([InputTokens] IS NULL OR [InputTokens]>=0) AND ([OutputTokens] IS NULL OR [OutputTokens]>=0) AND ([TotalTokens] IS NULL OR [TotalTokens]>=0)");
                t.HasCheckConstraint("CK_AiInvocations_Duration", "[DurationMs] IS NULL OR [DurationMs]>=0");
            });
            b.HasKey(x => x.Id);
            b.Property(x => x.TraceId).HasMaxLength(128).IsRequired();
            b.Property(x => x.PromptVersion).HasMaxLength(64).IsRequired();
            b.Property(x => x.Model).HasMaxLength(128).IsRequired();
            b.Property(x => x.ErrorCode).HasMaxLength(64);
            b.Property(x => x.UsageStatus).HasMaxLength(20).IsRequired();
            b.HasIndex(x => new { x.StartedAt, x.Id });
            b.HasIndex(x => x.TraceId);
        });

        model.Entity<CustomerAddress>(b =>
        {
            b.ToTable("CustomerAddresses");
            b.HasKey(x => x.Id);
            b.Property(x => x.UserId).IsRequired();
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
            b.Property(x => x.RecipientName).HasMaxLength(100).IsRequired();
            b.Property(x => x.Phone).HasMaxLength(16).IsRequired();
            b.Property(x => x.AddressLine).HasMaxLength(250).IsRequired();
            b.Property(x => x.Ward).HasMaxLength(100);
            b.Property(x => x.District).HasMaxLength(100).IsRequired();
            b.Property(x => x.City).HasMaxLength(100).IsRequired();
            b.HasIndex(x => x.UserId).IsUnique().HasFilter("[IsDefault] = 1");
            b.HasIndex(x => new { x.UserId, x.CreatedAt });
        });

        model.Entity<Product>(b =>
        {
            b.ToTable("Products");
            b.HasKey(x => x.Id);
            b.Property(x => x.Name).HasMaxLength(200).IsRequired();
            b.Property(x => x.Description).HasMaxLength(4000).IsRequired();
            b.Property(x => x.Category).HasMaxLength(30);
            b.Property(x => x.ImageUrl).HasMaxLength(500);
            b.Property(x => x.Model3dUrl).HasMaxLength(500);
            b.Property(x => x.SellerName).HasMaxLength(150);
            b.HasOne<Seller>().WithMany().HasForeignKey(x => x.SellerId).OnDelete(DeleteBehavior.Restrict);
            b.Property(x => x.WarehouseName).HasMaxLength(150);
            b.HasMany(x => x.Variants).WithOne(x => x.Product).HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => x.IsPublished);
        });
        model.Entity<ReadingSample>(b =>
        {
            b.ToTable("ReadingSamples");
            b.HasKey(x => x.ProductId);
            b.Property(x => x.Slug).HasMaxLength(100).IsRequired();
            b.HasIndex(x => x.Slug).IsUnique();
            b.Property(x => x.Title).HasMaxLength(200).IsRequired();
            b.Property(x => x.Author).HasMaxLength(150).IsRequired();
            b.Property(x => x.Source).HasMaxLength(500).IsRequired();
            b.Property(x => x.RightsBasis).HasMaxLength(500).IsRequired();
            b.Property(x => x.Status).HasMaxLength(20).IsRequired();
            b.Property(x => x.ApprovedByUserId).HasMaxLength(128);
            b.HasOne<Product>().WithOne().HasForeignKey<ReadingSample>(x => x.ProductId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.ApprovedByUserId).OnDelete(DeleteBehavior.Restrict);
            b.HasMany(x => x.Chapters).WithOne().HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Cascade);
            b.HasIndex(x => new { x.Status, x.UpdatedAt });
        });
        model.Entity<ReadingChapter>(b =>
        {
            b.ToTable("ReadingChapters", t => t.HasCheckConstraint("CK_ReadingChapters_Number", "[Number] > 0"));
            b.HasKey(x => new { x.ProductId, x.Number });
            b.Property(x => x.Title).HasMaxLength(200).IsRequired();
            b.Property(x => x.Content).HasMaxLength(20000).IsRequired();
        });
        model.Entity<Seller>(b =>
        {
            b.ToTable("Sellers"); b.HasKey(x => x.Id);
            b.Property(x => x.Name).HasMaxLength(150).IsRequired();
            b.HasIndex(x => x.Name).IsUnique();
        });
        model.Entity<Warehouse>(b =>
        {
            b.ToTable("Warehouses"); b.HasKey(x => x.Id);
            b.Property(x => x.Code).HasMaxLength(40).IsRequired();
            b.Property(x => x.Name).HasMaxLength(150).IsRequired();
            b.HasOne(x => x.Seller).WithMany().HasForeignKey(x => x.SellerId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => x.Code).IsUnique();
            b.HasIndex(x => x.SellerId).IsUnique().HasFilter("[IsDefault] = 1");
        });
        model.Entity<WarehouseSupplier>(b =>
        {
            b.ToTable("WarehouseSuppliers"); b.HasKey(x => x.Id);
            b.Property(x => x.Code).HasMaxLength(40).IsRequired();
            b.Property(x => x.Name).HasMaxLength(150).IsRequired();
            b.Property(x => x.Phone).HasMaxLength(30);
            b.Property(x => x.Email).HasMaxLength(254);
            b.HasOne(x => x.Seller).WithMany().HasForeignKey(x => x.SellerId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.SellerId, x.Code }).IsUnique();
            b.HasIndex(x => new { x.SellerId, x.Name });
        });
        model.Entity<WarehouseUserGrant>(b =>
        {
            b.ToTable("WarehouseUserGrants");
            b.HasKey(x => new { x.WarehouseId, x.UserId });
            b.Property(x => x.UserId).HasMaxLength(128).IsRequired();
            b.Property(x => x.GrantedByUserId).HasMaxLength(128).IsRequired();
            b.HasOne(x => x.Warehouse).WithMany().HasForeignKey(x => x.WarehouseId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => x.UserId);
        });
        model.Entity<WarehouseStock>(b =>
        {
            b.ToTable("WarehouseStocks", t => t.HasCheckConstraint("CK_WarehouseStocks_Quantity", "[Quantity] >= 0"));
            b.HasKey(x => new { x.WarehouseId, x.VariantId });
            b.HasOne(x => x.Warehouse).WithMany().HasForeignKey(x => x.WarehouseId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne(x => x.Variant).WithMany().HasForeignKey(x => x.VariantId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => x.VariantId);
        });
        model.Entity<WarehouseMovement>(b =>
        {
            b.ToTable("WarehouseMovements", t => t.HasCheckConstraint("CK_WarehouseMovements_Delta", "[Delta] <> 0"));
            b.HasKey(x => x.Id);
            b.Property(x => x.Reason).HasMaxLength(200).IsRequired();
            b.Property(x => x.ActorUserId).HasMaxLength(128);
            b.HasOne<Warehouse>().WithMany().HasForeignKey(x => x.WarehouseId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<ProductVariant>().WithMany().HasForeignKey(x => x.VariantId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<StockDocument>().WithMany().HasForeignKey(x => x.StockDocumentId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.WarehouseId, x.VariantId, x.CreatedAt });
            b.HasOne<WarehouseTransfer>().WithMany().HasForeignKey(x => x.WarehouseTransferId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.WarehouseTransferId, x.WarehouseId }).IsUnique()
                .HasFilter("[WarehouseTransferId] IS NOT NULL");
        });
        model.Entity<WarehouseTransfer>(b =>
        {
            b.ToTable("WarehouseTransfers", t =>
            {
                t.HasCheckConstraint("CK_WarehouseTransfers_Quantity", "[Quantity] BETWEEN 1 AND 100000");
                t.HasCheckConstraint("CK_WarehouseTransfers_Warehouses", "[FromWarehouseId] <> [ToWarehouseId]");
                t.HasCheckConstraint("CK_WarehouseTransfers_GlobalStock", "[GlobalStock] >= 0");
            });
            b.HasKey(x => x.Id);
            b.Property(x => x.Reason).HasMaxLength(190).IsRequired();
            b.Property(x => x.ActorUserId).HasMaxLength(128).IsRequired();
            b.HasOne<ProductVariant>().WithMany().HasForeignKey(x => x.VariantId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<Warehouse>().WithMany().HasForeignKey(x => x.FromWarehouseId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<Warehouse>().WithMany().HasForeignKey(x => x.ToWarehouseId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.FromWarehouseId, x.CreatedAt });
            b.HasIndex(x => new { x.ToWarehouseId, x.CreatedAt });
        });
        model.Entity<StockLot>(b =>
        {
            b.ToTable("StockLots", t => t.HasCheckConstraint("CK_StockLots_Quantity", "[Quantity] >= 0"));
            b.HasKey(x => x.Id);
            b.Property(x => x.Code).HasMaxLength(80).IsRequired();
            b.HasOne<WarehouseStock>().WithMany().HasForeignKey(x => new { x.WarehouseId, x.VariantId }).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.WarehouseId, x.VariantId, x.Code }).IsUnique();
            b.HasIndex(x => new { x.VariantId, x.ExpiresAt, x.Id });
        });
        model.Entity<StockLotMovement>(b =>
        {
            b.ToTable("StockLotMovements", t => t.HasCheckConstraint("CK_StockLotMovements_Delta", "[Delta] <> 0"));
            b.HasKey(x => x.Id);
            b.HasOne<StockLot>().WithMany().HasForeignKey(x => x.LotId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<WarehouseMovement>().WithMany().HasForeignKey(x => x.WarehouseMovementId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.LotId, x.WarehouseMovementId }).IsUnique();
        });
        model.Entity<OrderLotAllocation>(b =>
        {
            b.ToTable("OrderLotAllocations", t => t.HasCheckConstraint("CK_OrderLotAllocations_Quantity", "[Quantity] > 0"));
            b.HasKey(x => new { x.OrderId, x.LotId });
            b.HasOne<Order>().WithMany().HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<StockLot>().WithMany().HasForeignKey(x => x.LotId).OnDelete(DeleteBehavior.Restrict);
        });
        model.Entity<StockDocument>(b =>
        {
            b.ToTable("StockDocuments", t =>
            {
                t.HasCheckConstraint("CK_StockDocuments_Type", "[Type] IN ('receipt','issue')");
                t.HasCheckConstraint("CK_StockDocuments_Status", "[Status] IN ('draft','posted','cancelled')");
            });
            b.HasKey(x => x.Id);
            b.Property(x => x.Type).HasMaxLength(20).IsRequired();
            b.Property(x => x.Status).HasMaxLength(20).IsRequired();
            b.Property(x => x.Reason).HasMaxLength(200).IsRequired();
            b.Property(x => x.CreatedByUserId).HasMaxLength(128).IsRequired();
            b.Property(x => x.PostedByUserId).HasMaxLength(128);
            b.HasOne(x => x.Warehouse).WithMany().HasForeignKey(x => x.WarehouseId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<WarehouseSupplier>().WithMany().HasForeignKey(x => x.SupplierId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.CreatedByUserId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.PostedByUserId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.WarehouseId, x.CreatedAt, x.Id });
            b.HasMany(x => x.Lines).WithOne(x => x.Document).HasForeignKey(x => x.DocumentId).OnDelete(DeleteBehavior.Cascade);
        });
        model.Entity<StockDocumentLine>(b =>
        {
            b.ToTable("StockDocumentLines", t => t.HasCheckConstraint("CK_StockDocumentLines_Quantity", "[Quantity] BETWEEN 1 AND 100000"));
            b.Property(x => x.LotCode).HasMaxLength(80);
            b.HasOne<StockLot>().WithMany().HasForeignKey(x => x.LotId).OnDelete(DeleteBehavior.Restrict);
            b.HasKey(x => new { x.DocumentId, x.VariantId });
            b.Property(x => x.Sku).HasMaxLength(80).IsRequired();
            b.HasOne<ProductVariant>().WithMany().HasForeignKey(x => x.VariantId).OnDelete(DeleteBehavior.Restrict);
        });
        model.Entity<OrderStockAllocation>(b =>
        {
            b.ToTable("OrderStockAllocations", t => t.HasCheckConstraint("CK_OrderStockAllocations_Quantity", "[Quantity] > 0"));
            b.HasKey(x => new { x.OrderId, x.VariantId, x.WarehouseId });
            b.HasOne<Order>().WithMany().HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<ProductVariant>().WithMany().HasForeignKey(x => x.VariantId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<Warehouse>().WithMany().HasForeignKey(x => x.WarehouseId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.VariantId, x.WarehouseId });
        });
        model.Entity<ProductVariant>(b =>
        {
            b.ToTable("ProductVariants", t =>
            {
                t.HasCheckConstraint("CK_ProductVariants_Price", "[PriceVnd] BETWEEN 0 AND 1000000000000");
                t.HasCheckConstraint("CK_ProductVariants_Stock", "[Stock] >= 0");
            });
            b.HasKey(x => x.Id);
            b.Property(x => x.Sku).HasMaxLength(80).IsRequired();
            b.Property(x => x.Name).HasMaxLength(150).IsRequired();
            b.HasOne<Seller>().WithMany().HasForeignKey(x => x.SellerId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.SellerId, x.Sku }).IsUnique();
            b.HasIndex(x => new { x.ProductId, x.IsActive });
        });
        model.Entity<ProductVariantAttribute>(b =>
        {
            b.ToTable("ProductVariantAttributes");
            b.HasKey(x => new { x.VariantId, x.Key });
            b.Property(x => x.Key).HasMaxLength(40).IsRequired();
            b.Property(x => x.Value).HasMaxLength(120).IsRequired();
            b.HasOne(x => x.Variant).WithMany(x => x.Attributes)
                .HasForeignKey(x => x.VariantId).OnDelete(DeleteBehavior.Cascade);
        });
        model.Entity<Cart>(b =>
        {
            b.ToTable("Carts");
            b.HasKey(x => x.Id);
            b.Property(x => x.UserId).IsRequired();
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => x.UserId);
            b.HasMany(x => x.Items).WithOne(x => x.Cart).HasForeignKey(x => x.CartId).OnDelete(DeleteBehavior.Cascade);
        });
        model.Entity<InventoryMovement>(b =>
        {
            b.ToTable("InventoryMovements", t => t.HasCheckConstraint("CK_InventoryMovements_Delta", "[Delta] <> 0"));
            b.HasKey(x => x.Id);
            b.Property(x => x.Reason).HasMaxLength(200).IsRequired();
            b.Property(x => x.ActorUserId).HasMaxLength(450);
            b.HasOne<ProductVariant>().WithMany().HasForeignKey(x => x.VariantId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<StockDocument>().WithMany().HasForeignKey(x => x.StockDocumentId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.VariantId, x.CreatedAt });
        });
        model.Entity<AdminAuditEvent>(b =>
        {
            b.ToTable("AdminAuditEvents");
            b.HasKey(x => x.Id);
            b.Property(x => x.ActorUserId).HasMaxLength(128).IsRequired();
            b.Property(x => x.TargetUserId).HasMaxLength(128).IsRequired();
            b.Property(x => x.Action).HasMaxLength(64).IsRequired();
            b.Property(x => x.Detail).HasMaxLength(200).IsRequired();
            b.HasIndex(x => x.CreatedAt);
            b.HasIndex(x => new { x.TargetUserId, x.CreatedAt });
        });
        model.Entity<CartItem>(b =>
        {
            b.ToTable("CartItems", t => t.HasCheckConstraint("CK_CartItems_Quantity", "[Quantity] BETWEEN 1 AND 99"));
            b.HasKey(x => new { x.CartId, x.VariantId });
            b.HasOne(x => x.Variant).WithMany().HasForeignKey(x => x.VariantId).OnDelete(DeleteBehavior.Restrict);
        });
        model.Entity<CheckoutQuote>(b =>
        {
            b.ToTable("CheckoutQuotes", t =>
            {
                t.HasCheckConstraint("CK_CheckoutQuotes_Amounts", "[SubtotalVnd] >= 0 AND [ShippingVnd] >= 0 AND [TotalVnd] = [SubtotalVnd] + [ShippingVnd]");
                t.HasCheckConstraint("CK_CheckoutQuotes_Expiry", "[ExpiresAt] > [CreatedAt]");
            });
            b.HasKey(x => x.Id);
            b.Property(x => x.UserId).HasMaxLength(128).IsRequired();
            b.Property(x => x.AddressSelectionKey).HasMaxLength(80).IsRequired();
            b.Property(x => x.RecipientName).HasMaxLength(100).IsRequired();
            b.Property(x => x.Phone).HasMaxLength(16).IsRequired();
            b.Property(x => x.AddressLine).HasMaxLength(250).IsRequired();
            b.Property(x => x.Ward).HasMaxLength(100);
            b.Property(x => x.District).HasMaxLength(100).IsRequired();
            b.Property(x => x.City).HasMaxLength(100).IsRequired();
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<Cart>().WithMany().HasForeignKey(x => x.CartId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.UserId, x.ExpiresAt });
            b.HasMany(x => x.Lines).WithOne().HasForeignKey(x => x.QuoteId).OnDelete(DeleteBehavior.Cascade);
            b.HasMany(x => x.Parcels).WithOne().HasForeignKey(x => x.QuoteId).OnDelete(DeleteBehavior.Cascade);
        });
        model.Entity<CheckoutQuoteLine>(b =>
        {
            b.ToTable("CheckoutQuoteLines", t =>
            {
                t.HasCheckConstraint("CK_CheckoutQuoteLines_Quantity", "[Quantity] > 0");
                t.HasCheckConstraint("CK_CheckoutQuoteLines_Price", "[UnitPriceVnd] >= 0");
            });
            b.HasKey(x => new { x.QuoteId, x.VariantId });
            b.Property(x => x.Sku).HasMaxLength(80).IsRequired();
            b.Property(x => x.ProductName).HasMaxLength(200).IsRequired();
            b.Property(x => x.VariantName).HasMaxLength(150).IsRequired();
            b.HasOne<ProductVariant>().WithMany().HasForeignKey(x => x.VariantId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<Seller>().WithMany().HasForeignKey(x => x.SellerId).OnDelete(DeleteBehavior.Restrict);
        });
        model.Entity<CheckoutQuoteParcel>(b =>
        {
            b.ToTable("CheckoutQuoteParcels", t => t.HasCheckConstraint("CK_CheckoutQuoteParcels_Quantity", "[Quantity] > 0 AND [ShippingVnd] >= 0"));
            b.HasKey(x => x.Id);
            b.HasIndex(x => new { x.QuoteId, x.WarehouseId }).IsUnique();
            b.HasOne<Seller>().WithMany().HasForeignKey(x => x.SellerId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<Warehouse>().WithMany().HasForeignKey(x => x.WarehouseId).OnDelete(DeleteBehavior.Restrict);
        });
        model.Entity<CheckoutBatch>(b =>
        {
            b.ToTable("CheckoutBatches", t => t.HasCheckConstraint("CK_CheckoutBatches_Total", "[TotalVnd] >= 0"));
            b.HasKey(x => x.Id);
            b.Property(x => x.UserId).HasMaxLength(128).IsRequired();
            b.Property(x => x.IdempotencyKey).HasMaxLength(100).IsRequired();
            b.Property(x => x.PaymentMethod).HasMaxLength(32).IsRequired();
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<CheckoutQuote>().WithMany().HasForeignKey(x => x.QuoteId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.UserId, x.IdempotencyKey }).IsUnique();
            b.HasIndex(x => x.QuoteId).IsUnique();
            b.HasMany(x => x.Orders).WithOne().HasForeignKey(x => x.CheckoutBatchId).OnDelete(DeleteBehavior.Restrict);
        });
        model.Entity<Order>(b =>
        {
            b.ToTable("Orders", t => t.HasCheckConstraint("CK_Orders_Total", "[TotalVnd] >= 0"));
            b.HasKey(x => x.Id);
            b.Property(x => x.UserId).IsRequired();
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<Seller>().WithMany().HasForeignKey(x => x.SellerId).OnDelete(DeleteBehavior.Restrict);
            b.Property(x => x.IdempotencyKey).HasMaxLength(100).IsRequired();
            b.Property(x => x.PaymentMethod).HasMaxLength(32);
            b.Property(x => x.AddressSelectionKey).HasMaxLength(80);
            b.Property(x => x.DeliveryRecipientName).HasMaxLength(100);
            b.Property(x => x.DeliveryPhone).HasMaxLength(16);
            b.Property(x => x.DeliveryAddressLine).HasMaxLength(250);
            b.Property(x => x.DeliveryWard).HasMaxLength(100);
            b.Property(x => x.DeliveryDistrict).HasMaxLength(100);
            b.Property(x => x.DeliveryCity).HasMaxLength(100);
            b.Property(x => x.Status).HasMaxLength(32).IsRequired();
            b.HasIndex(x => new { x.UserId, x.IdempotencyKey }).IsUnique();
            b.HasIndex(x => new { x.UserId, x.CreatedAt });
            b.HasIndex(x => new { x.Status, x.ExpiresAt });
            b.HasMany(x => x.Items).WithOne(x => x.Order).HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Cascade);
            b.HasMany(x => x.StatusEvents).WithOne(x => x.Order).HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Cascade);
        });
        model.Entity<OrderStatusEvent>(b =>
        {
            b.ToTable("OrderStatusEvents");
            b.HasKey(x => x.Id);
            b.Property(x => x.FromStatus).HasMaxLength(32);
            b.Property(x => x.ToStatus).HasMaxLength(32).IsRequired();
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.ActorUserId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.OrderId, x.OccurredAt });
        });
        model.Entity<Shipment>(b =>
        {
            b.ToTable("Shipments");
            b.HasKey(x => x.Id);
            b.Property(x => x.Status).HasMaxLength(32).IsRequired();
            b.HasOne<Order>().WithMany(x => x.Shipments).HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<Warehouse>().WithMany().HasForeignKey(x => x.WarehouseId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.OrderId, x.WarehouseId }).IsUnique();
            b.HasIndex(x => new { x.Status, x.UpdatedAt });
            b.HasMany(x => x.Lines).WithOne().HasForeignKey(x => x.ShipmentId).OnDelete(DeleteBehavior.Cascade);
        });
        model.Entity<ShipmentLine>(b =>
        {
            b.ToTable("ShipmentLines", t => t.HasCheckConstraint("CK_ShipmentLines_Quantity", "[Quantity] > 0"));
            b.HasKey(x => new { x.ShipmentId, x.VariantId });
            b.HasOne<ProductVariant>().WithMany().HasForeignKey(x => x.VariantId).OnDelete(DeleteBehavior.Restrict);
        });
        model.Entity<ReturnCase>(b =>
        {
            b.ToTable("ReturnCases");
            b.HasKey(x => x.Id);
            b.Property(x => x.UserId).HasMaxLength(128).IsRequired();
            b.Property(x => x.Reason).HasMaxLength(1000).IsRequired();
            b.Property(x => x.Status).HasMaxLength(20).IsRequired();
            b.Property(x => x.DecisionNote).HasMaxLength(1000);
            b.Property(x => x.DecidedByUserId).HasMaxLength(128);
            b.HasOne<Order>().WithMany().HasForeignKey(x => x.OrderId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<CommerceUser>().WithMany().HasForeignKey(x => x.DecidedByUserId).OnDelete(DeleteBehavior.Restrict);
            b.HasIndex(x => new { x.OrderId, x.CreatedAt });
            b.HasIndex(x => new { x.Status, x.CreatedAt });
            b.HasMany(x => x.Lines).WithOne().HasForeignKey(x => x.ReturnCaseId).OnDelete(DeleteBehavior.Cascade);
        });
        model.Entity<ReturnLine>(b =>
        {
            b.ToTable("ReturnLines", t => t.HasCheckConstraint("CK_ReturnLines_Quantity", "[Quantity] > 0"));
            b.HasKey(x => new { x.ReturnCaseId, x.VariantId });
            b.HasOne<ProductVariant>().WithMany().HasForeignKey(x => x.VariantId).OnDelete(DeleteBehavior.Restrict);
        });
        model.Entity<OrderItem>(b =>
        {
            b.ToTable("OrderItems", t =>
            {
                t.HasCheckConstraint("CK_OrderItems_Quantity", "[Quantity] > 0");
                t.HasCheckConstraint("CK_OrderItems_Price", "[UnitPriceVnd] >= 0");
            });
            b.HasKey(x => new { x.OrderId, x.VariantId });
            b.Property(x => x.Sku).HasMaxLength(80).IsRequired();
            b.Property(x => x.ProductName).HasMaxLength(200).IsRequired();
            b.Property(x => x.VariantName).HasMaxLength(150).IsRequired();
            b.HasOne<ProductVariant>().WithMany().HasForeignKey(x => x.VariantId).OnDelete(DeleteBehavior.Restrict);
        });
    }
}
