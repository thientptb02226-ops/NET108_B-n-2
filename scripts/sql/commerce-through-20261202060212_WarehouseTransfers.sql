IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    IF SCHEMA_ID(N'commerce') IS NULL EXEC(N'CREATE SCHEMA [commerce];');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE TABLE [commerce].[AspNetRoles] (
        [Id] nvarchar(128) NOT NULL,
        [Name] nvarchar(256) NULL,
        [NormalizedName] nvarchar(256) NULL,
        [ConcurrencyStamp] nvarchar(max) NULL,
        CONSTRAINT [PK_AspNetRoles] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE TABLE [commerce].[AspNetUsers] (
        [Id] nvarchar(128) NOT NULL,
        [UserName] nvarchar(256) NULL,
        [NormalizedUserName] nvarchar(256) NULL,
        [Email] nvarchar(256) NULL,
        [NormalizedEmail] nvarchar(256) NULL,
        [EmailConfirmed] bit NOT NULL,
        [PasswordHash] nvarchar(max) NULL,
        [SecurityStamp] nvarchar(max) NULL,
        [ConcurrencyStamp] nvarchar(max) NULL,
        [PhoneNumber] nvarchar(max) NULL,
        [PhoneNumberConfirmed] bit NOT NULL,
        [TwoFactorEnabled] bit NOT NULL,
        [LockoutEnd] datetimeoffset NULL,
        [LockoutEnabled] bit NOT NULL,
        [AccessFailedCount] int NOT NULL,
        CONSTRAINT [PK_AspNetUsers] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE TABLE [commerce].[Products] (
        [Id] uniqueidentifier NOT NULL,
        [Name] nvarchar(200) NOT NULL,
        [Description] nvarchar(4000) NOT NULL,
        [IsPublished] bit NOT NULL,
        [CreatedAt] datetimeoffset NOT NULL,
        CONSTRAINT [PK_Products] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE TABLE [commerce].[AspNetRoleClaims] (
        [Id] int NOT NULL IDENTITY,
        [RoleId] nvarchar(128) NOT NULL,
        [ClaimType] nvarchar(max) NULL,
        [ClaimValue] nvarchar(max) NULL,
        CONSTRAINT [PK_AspNetRoleClaims] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AspNetRoleClaims_AspNetRoles_RoleId] FOREIGN KEY ([RoleId]) REFERENCES [commerce].[AspNetRoles] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE TABLE [commerce].[AspNetUserClaims] (
        [Id] int NOT NULL IDENTITY,
        [UserId] nvarchar(128) NOT NULL,
        [ClaimType] nvarchar(max) NULL,
        [ClaimValue] nvarchar(max) NULL,
        CONSTRAINT [PK_AspNetUserClaims] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AspNetUserClaims_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE TABLE [commerce].[AspNetUserLogins] (
        [LoginProvider] nvarchar(128) NOT NULL,
        [ProviderKey] nvarchar(128) NOT NULL,
        [ProviderDisplayName] nvarchar(max) NULL,
        [UserId] nvarchar(128) NOT NULL,
        CONSTRAINT [PK_AspNetUserLogins] PRIMARY KEY ([LoginProvider], [ProviderKey]),
        CONSTRAINT [FK_AspNetUserLogins_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE TABLE [commerce].[AspNetUserRoles] (
        [UserId] nvarchar(128) NOT NULL,
        [RoleId] nvarchar(128) NOT NULL,
        CONSTRAINT [PK_AspNetUserRoles] PRIMARY KEY ([UserId], [RoleId]),
        CONSTRAINT [FK_AspNetUserRoles_AspNetRoles_RoleId] FOREIGN KEY ([RoleId]) REFERENCES [commerce].[AspNetRoles] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_AspNetUserRoles_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE TABLE [commerce].[AspNetUserTokens] (
        [UserId] nvarchar(128) NOT NULL,
        [LoginProvider] nvarchar(128) NOT NULL,
        [Name] nvarchar(128) NOT NULL,
        [Value] nvarchar(max) NULL,
        CONSTRAINT [PK_AspNetUserTokens] PRIMARY KEY ([UserId], [LoginProvider], [Name]),
        CONSTRAINT [FK_AspNetUserTokens_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE TABLE [commerce].[Carts] (
        [Id] uniqueidentifier NOT NULL,
        [UserId] nvarchar(128) NOT NULL,
        [CreatedAt] datetimeoffset NOT NULL,
        [UpdatedAt] datetimeoffset NOT NULL,
        CONSTRAINT [PK_Carts] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Carts_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE TABLE [commerce].[ExternalLoginTickets] (
        [Id] uniqueidentifier NOT NULL,
        [CodeHash] nvarchar(64) NOT NULL,
        [UserId] nvarchar(128) NOT NULL,
        [ExpiresAt] datetimeoffset NOT NULL,
        [RedeemedAt] datetimeoffset NULL,
        CONSTRAINT [PK_ExternalLoginTickets] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_ExternalLoginTickets_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE TABLE [commerce].[Orders] (
        [Id] uniqueidentifier NOT NULL,
        [UserId] nvarchar(128) NOT NULL,
        [CartId] uniqueidentifier NOT NULL,
        [IdempotencyKey] nvarchar(100) NOT NULL,
        [TotalVnd] bigint NOT NULL,
        [Status] nvarchar(32) NOT NULL,
        [CreatedAt] datetimeoffset NOT NULL,
        [ExpiresAt] datetimeoffset NOT NULL,
        CONSTRAINT [PK_Orders] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_Orders_Total] CHECK ([TotalVnd] >= 0),
        CONSTRAINT [FK_Orders_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE TABLE [commerce].[ProductVariants] (
        [Id] uniqueidentifier NOT NULL,
        [ProductId] uniqueidentifier NOT NULL,
        [Sku] nvarchar(80) NOT NULL,
        [Name] nvarchar(150) NOT NULL,
        [PriceVnd] bigint NOT NULL,
        [Stock] int NOT NULL,
        [IsActive] bit NOT NULL,
        CONSTRAINT [PK_ProductVariants] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_ProductVariants_Price] CHECK ([PriceVnd] BETWEEN 0 AND 1000000000000),
        CONSTRAINT [CK_ProductVariants_Stock] CHECK ([Stock] >= 0),
        CONSTRAINT [FK_ProductVariants_Products_ProductId] FOREIGN KEY ([ProductId]) REFERENCES [commerce].[Products] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE TABLE [commerce].[CartItems] (
        [CartId] uniqueidentifier NOT NULL,
        [VariantId] uniqueidentifier NOT NULL,
        [Quantity] int NOT NULL,
        CONSTRAINT [PK_CartItems] PRIMARY KEY ([CartId], [VariantId]),
        CONSTRAINT [CK_CartItems_Quantity] CHECK ([Quantity] BETWEEN 1 AND 99),
        CONSTRAINT [FK_CartItems_Carts_CartId] FOREIGN KEY ([CartId]) REFERENCES [commerce].[Carts] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_CartItems_ProductVariants_VariantId] FOREIGN KEY ([VariantId]) REFERENCES [commerce].[ProductVariants] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE TABLE [commerce].[InventoryMovements] (
        [Id] uniqueidentifier NOT NULL,
        [VariantId] uniqueidentifier NOT NULL,
        [Delta] int NOT NULL,
        [Reason] nvarchar(200) NOT NULL,
        [ActorUserId] nvarchar(450) NULL,
        [OrderId] uniqueidentifier NULL,
        [CreatedAt] datetimeoffset NOT NULL,
        CONSTRAINT [PK_InventoryMovements] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_InventoryMovements_Delta] CHECK ([Delta] <> 0),
        CONSTRAINT [FK_InventoryMovements_ProductVariants_VariantId] FOREIGN KEY ([VariantId]) REFERENCES [commerce].[ProductVariants] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE TABLE [commerce].[OrderItems] (
        [OrderId] uniqueidentifier NOT NULL,
        [VariantId] uniqueidentifier NOT NULL,
        [Sku] nvarchar(80) NOT NULL,
        [ProductName] nvarchar(200) NOT NULL,
        [VariantName] nvarchar(150) NOT NULL,
        [UnitPriceVnd] bigint NOT NULL,
        [Quantity] int NOT NULL,
        CONSTRAINT [PK_OrderItems] PRIMARY KEY ([OrderId], [VariantId]),
        CONSTRAINT [CK_OrderItems_Price] CHECK ([UnitPriceVnd] >= 0),
        CONSTRAINT [CK_OrderItems_Quantity] CHECK ([Quantity] > 0),
        CONSTRAINT [FK_OrderItems_Orders_OrderId] FOREIGN KEY ([OrderId]) REFERENCES [commerce].[Orders] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_OrderItems_ProductVariants_VariantId] FOREIGN KEY ([VariantId]) REFERENCES [commerce].[ProductVariants] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE INDEX [IX_AspNetRoleClaims_RoleId] ON [commerce].[AspNetRoleClaims] ([RoleId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [RoleNameIndex] ON [commerce].[AspNetRoles] ([NormalizedName]) WHERE [NormalizedName] IS NOT NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE INDEX [IX_AspNetUserClaims_UserId] ON [commerce].[AspNetUserClaims] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE INDEX [IX_AspNetUserLogins_UserId] ON [commerce].[AspNetUserLogins] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE INDEX [IX_AspNetUserRoles_RoleId] ON [commerce].[AspNetUserRoles] ([RoleId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [EmailIndex] ON [commerce].[AspNetUsers] ([NormalizedEmail]) WHERE [NormalizedEmail] IS NOT NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [UserNameIndex] ON [commerce].[AspNetUsers] ([NormalizedUserName]) WHERE [NormalizedUserName] IS NOT NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE INDEX [IX_CartItems_VariantId] ON [commerce].[CartItems] ([VariantId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE INDEX [IX_Carts_UserId] ON [commerce].[Carts] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ExternalLoginTickets_CodeHash] ON [commerce].[ExternalLoginTickets] ([CodeHash]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE INDEX [IX_ExternalLoginTickets_ExpiresAt] ON [commerce].[ExternalLoginTickets] ([ExpiresAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE INDEX [IX_ExternalLoginTickets_UserId] ON [commerce].[ExternalLoginTickets] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE INDEX [IX_InventoryMovements_VariantId_CreatedAt] ON [commerce].[InventoryMovements] ([VariantId], [CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE INDEX [IX_OrderItems_VariantId] ON [commerce].[OrderItems] ([VariantId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE INDEX [IX_Orders_Status_ExpiresAt] ON [commerce].[Orders] ([Status], [ExpiresAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE INDEX [IX_Orders_UserId_CreatedAt] ON [commerce].[Orders] ([UserId], [CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Orders_UserId_IdempotencyKey] ON [commerce].[Orders] ([UserId], [IdempotencyKey]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE INDEX [IX_Products_IsPublished] ON [commerce].[Products] ([IsPublished]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE INDEX [IX_ProductVariants_ProductId_IsActive] ON [commerce].[ProductVariants] ([ProductId], [IsActive]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ProductVariants_Sku] ON [commerce].[ProductVariants] ([Sku]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261111100131_SqlServerInitial'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261111100131_SqlServerInitial', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261117094617_CatalogDemoMetadata'
)
BEGIN
    ALTER TABLE [commerce].[Products] ADD [Category] nvarchar(30) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261117094617_CatalogDemoMetadata'
)
BEGIN
    ALTER TABLE [commerce].[Products] ADD [ImageUrl] nvarchar(500) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261117094617_CatalogDemoMetadata'
)
BEGIN
    ALTER TABLE [commerce].[Products] ADD [IsDemo] bit NOT NULL DEFAULT CAST(0 AS bit);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261117094617_CatalogDemoMetadata'
)
BEGIN
    ALTER TABLE [commerce].[Products] ADD [SellerName] nvarchar(150) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261117094617_CatalogDemoMetadata'
)
BEGIN
    ALTER TABLE [commerce].[Products] ADD [WarehouseName] nvarchar(150) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261117094617_CatalogDemoMetadata'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261117094617_CatalogDemoMetadata', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261117155327_ProductModel3dUrl'
)
BEGIN
    ALTER TABLE [commerce].[Products] ADD [Model3dUrl] nvarchar(500) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261117155327_ProductModel3dUrl'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261117155327_ProductModel3dUrl', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261119150513_CustomerAddresses'
)
BEGIN
    CREATE TABLE [commerce].[CustomerAddresses] (
        [Id] uniqueidentifier NOT NULL,
        [UserId] nvarchar(128) NOT NULL,
        [RecipientName] nvarchar(100) NOT NULL,
        [Phone] nvarchar(16) NOT NULL,
        [AddressLine] nvarchar(250) NOT NULL,
        [Ward] nvarchar(100) NULL,
        [District] nvarchar(100) NOT NULL,
        [City] nvarchar(100) NOT NULL,
        [IsDefault] bit NOT NULL,
        [CreatedAt] datetimeoffset NOT NULL,
        CONSTRAINT [PK_CustomerAddresses] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_CustomerAddresses_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261119150513_CustomerAddresses'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [IX_CustomerAddresses_UserId] ON [commerce].[CustomerAddresses] ([UserId]) WHERE [IsDefault] = 1');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261119150513_CustomerAddresses'
)
BEGIN
    CREATE INDEX [IX_CustomerAddresses_UserId_CreatedAt] ON [commerce].[CustomerAddresses] ([UserId], [CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261119150513_CustomerAddresses'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261119150513_CustomerAddresses', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261119151503_OrderDeliveryAddress'
)
BEGIN
    ALTER TABLE [commerce].[Orders] ADD [AddressSelectionKey] nvarchar(80) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261119151503_OrderDeliveryAddress'
)
BEGIN
    ALTER TABLE [commerce].[Orders] ADD [DeliveryAddressLine] nvarchar(250) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261119151503_OrderDeliveryAddress'
)
BEGIN
    ALTER TABLE [commerce].[Orders] ADD [DeliveryCity] nvarchar(100) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261119151503_OrderDeliveryAddress'
)
BEGIN
    ALTER TABLE [commerce].[Orders] ADD [DeliveryDistrict] nvarchar(100) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261119151503_OrderDeliveryAddress'
)
BEGIN
    ALTER TABLE [commerce].[Orders] ADD [DeliveryPhone] nvarchar(16) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261119151503_OrderDeliveryAddress'
)
BEGIN
    ALTER TABLE [commerce].[Orders] ADD [DeliveryRecipientName] nvarchar(100) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261119151503_OrderDeliveryAddress'
)
BEGIN
    ALTER TABLE [commerce].[Orders] ADD [DeliveryWard] nvarchar(100) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261119151503_OrderDeliveryAddress'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261119151503_OrderDeliveryAddress', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261119152600_OrderStatusTimeline'
)
BEGIN
    ALTER TABLE [commerce].[Orders] ADD [DeliveredAt] datetimeoffset NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261119152600_OrderStatusTimeline'
)
BEGIN
    CREATE TABLE [commerce].[OrderStatusEvents] (
        [Id] uniqueidentifier NOT NULL,
        [OrderId] uniqueidentifier NOT NULL,
        [FromStatus] nvarchar(32) NULL,
        [ToStatus] nvarchar(32) NOT NULL,
        [ActorUserId] nvarchar(128) NULL,
        [OccurredAt] datetimeoffset NOT NULL,
        CONSTRAINT [PK_OrderStatusEvents] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_OrderStatusEvents_AspNetUsers_ActorUserId] FOREIGN KEY ([ActorUserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_OrderStatusEvents_Orders_OrderId] FOREIGN KEY ([OrderId]) REFERENCES [commerce].[Orders] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261119152600_OrderStatusTimeline'
)
BEGIN
    CREATE INDEX [IX_OrderStatusEvents_ActorUserId] ON [commerce].[OrderStatusEvents] ([ActorUserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261119152600_OrderStatusTimeline'
)
BEGIN
    CREATE INDEX [IX_OrderStatusEvents_OrderId_OccurredAt] ON [commerce].[OrderStatusEvents] ([OrderId], [OccurredAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261119152600_OrderStatusTimeline'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261119152600_OrderStatusTimeline', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261120124036_OrderPaymentMethod'
)
BEGIN
    ALTER TABLE [commerce].[Orders] ADD [PaymentMethod] nvarchar(32) NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261120124036_OrderPaymentMethod'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261120124036_OrderPaymentMethod', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261120124359_OptionalOrderExpiry'
)
BEGIN
    DECLARE @var nvarchar(max);
    SELECT @var = QUOTENAME([d].[name])
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[commerce].[Orders]') AND [c].[name] = N'ExpiresAt');
    IF @var IS NOT NULL EXEC(N'ALTER TABLE [commerce].[Orders] DROP CONSTRAINT ' + @var + ';');
    ALTER TABLE [commerce].[Orders] ALTER COLUMN [ExpiresAt] datetimeoffset NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261120124359_OptionalOrderExpiry'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261120124359_OptionalOrderExpiry', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261127145549_AdminStaffAudit'
)
BEGIN
    CREATE TABLE [commerce].[AdminAuditEvents] (
        [Id] uniqueidentifier NOT NULL,
        [ActorUserId] nvarchar(128) NOT NULL,
        [TargetUserId] nvarchar(128) NOT NULL,
        [Action] nvarchar(64) NOT NULL,
        [Detail] nvarchar(200) NOT NULL,
        [CreatedAt] datetimeoffset NOT NULL,
        CONSTRAINT [PK_AdminAuditEvents] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261127145549_AdminStaffAudit'
)
BEGIN
    CREATE INDEX [IX_AdminAuditEvents_CreatedAt] ON [commerce].[AdminAuditEvents] ([CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261127145549_AdminStaffAudit'
)
BEGIN
    CREATE INDEX [IX_AdminAuditEvents_TargetUserId_CreatedAt] ON [commerce].[AdminAuditEvents] ([TargetUserId], [CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261127145549_AdminStaffAudit'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261127145549_AdminStaffAudit', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130062115_WarehouseBalances'
)
BEGIN
    ALTER TABLE [commerce].[Products] ADD [SellerId] uniqueidentifier NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130062115_WarehouseBalances'
)
BEGIN
    CREATE TABLE [commerce].[Sellers] (
        [Id] uniqueidentifier NOT NULL,
        [Name] nvarchar(150) NOT NULL,
        [IsActive] bit NOT NULL,
        [CreatedAt] datetimeoffset NOT NULL,
        CONSTRAINT [PK_Sellers] PRIMARY KEY ([Id])
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130062115_WarehouseBalances'
)
BEGIN
    CREATE TABLE [commerce].[Warehouses] (
        [Id] uniqueidentifier NOT NULL,
        [SellerId] uniqueidentifier NOT NULL,
        [Code] nvarchar(40) NOT NULL,
        [Name] nvarchar(150) NOT NULL,
        [IsDefault] bit NOT NULL,
        [IsActive] bit NOT NULL,
        [CreatedAt] datetimeoffset NOT NULL,
        CONSTRAINT [PK_Warehouses] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Warehouses_Sellers_SellerId] FOREIGN KEY ([SellerId]) REFERENCES [commerce].[Sellers] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130062115_WarehouseBalances'
)
BEGIN
    CREATE TABLE [commerce].[OrderStockAllocations] (
        [OrderId] uniqueidentifier NOT NULL,
        [VariantId] uniqueidentifier NOT NULL,
        [WarehouseId] uniqueidentifier NOT NULL,
        [Quantity] int NOT NULL,
        CONSTRAINT [PK_OrderStockAllocations] PRIMARY KEY ([OrderId], [VariantId], [WarehouseId]),
        CONSTRAINT [CK_OrderStockAllocations_Quantity] CHECK ([Quantity] > 0),
        CONSTRAINT [FK_OrderStockAllocations_Orders_OrderId] FOREIGN KEY ([OrderId]) REFERENCES [commerce].[Orders] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_OrderStockAllocations_ProductVariants_VariantId] FOREIGN KEY ([VariantId]) REFERENCES [commerce].[ProductVariants] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_OrderStockAllocations_Warehouses_WarehouseId] FOREIGN KEY ([WarehouseId]) REFERENCES [commerce].[Warehouses] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130062115_WarehouseBalances'
)
BEGIN
    CREATE TABLE [commerce].[WarehouseMovements] (
        [Id] uniqueidentifier NOT NULL,
        [WarehouseId] uniqueidentifier NOT NULL,
        [VariantId] uniqueidentifier NOT NULL,
        [Delta] int NOT NULL,
        [Reason] nvarchar(200) NOT NULL,
        [OrderId] uniqueidentifier NULL,
        [ActorUserId] nvarchar(128) NULL,
        [CreatedAt] datetimeoffset NOT NULL,
        CONSTRAINT [PK_WarehouseMovements] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_WarehouseMovements_Delta] CHECK ([Delta] <> 0),
        CONSTRAINT [FK_WarehouseMovements_ProductVariants_VariantId] FOREIGN KEY ([VariantId]) REFERENCES [commerce].[ProductVariants] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_WarehouseMovements_Warehouses_WarehouseId] FOREIGN KEY ([WarehouseId]) REFERENCES [commerce].[Warehouses] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130062115_WarehouseBalances'
)
BEGIN
    CREATE TABLE [commerce].[WarehouseStocks] (
        [WarehouseId] uniqueidentifier NOT NULL,
        [VariantId] uniqueidentifier NOT NULL,
        [Quantity] int NOT NULL,
        CONSTRAINT [PK_WarehouseStocks] PRIMARY KEY ([WarehouseId], [VariantId]),
        CONSTRAINT [CK_WarehouseStocks_Quantity] CHECK ([Quantity] >= 0),
        CONSTRAINT [FK_WarehouseStocks_ProductVariants_VariantId] FOREIGN KEY ([VariantId]) REFERENCES [commerce].[ProductVariants] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_WarehouseStocks_Warehouses_WarehouseId] FOREIGN KEY ([WarehouseId]) REFERENCES [commerce].[Warehouses] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130062115_WarehouseBalances'
)
BEGIN
    CREATE INDEX [IX_Products_SellerId] ON [commerce].[Products] ([SellerId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130062115_WarehouseBalances'
)
BEGIN
    CREATE INDEX [IX_OrderStockAllocations_VariantId_WarehouseId] ON [commerce].[OrderStockAllocations] ([VariantId], [WarehouseId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130062115_WarehouseBalances'
)
BEGIN
    CREATE INDEX [IX_OrderStockAllocations_WarehouseId] ON [commerce].[OrderStockAllocations] ([WarehouseId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130062115_WarehouseBalances'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Sellers_Name] ON [commerce].[Sellers] ([Name]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130062115_WarehouseBalances'
)
BEGIN
    CREATE INDEX [IX_WarehouseMovements_VariantId] ON [commerce].[WarehouseMovements] ([VariantId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130062115_WarehouseBalances'
)
BEGIN
    CREATE INDEX [IX_WarehouseMovements_WarehouseId_VariantId_CreatedAt] ON [commerce].[WarehouseMovements] ([WarehouseId], [VariantId], [CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130062115_WarehouseBalances'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Warehouses_Code] ON [commerce].[Warehouses] ([Code]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130062115_WarehouseBalances'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [IX_Warehouses_SellerId] ON [commerce].[Warehouses] ([SellerId]) WHERE [IsDefault] = 1');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130062115_WarehouseBalances'
)
BEGIN
    CREATE INDEX [IX_WarehouseStocks_VariantId] ON [commerce].[WarehouseStocks] ([VariantId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130062115_WarehouseBalances'
)
BEGIN
    EXEC(N'INSERT INTO [commerce].[Sellers] ([Id], [Name], [IsActive], [CreatedAt])
    SELECT NEWID(), names.[Name], 1, SYSDATETIMEOFFSET()
    FROM (
        SELECT DISTINCT COALESCE(NULLIF(LTRIM(RTRIM([SellerName])), N''''), N''Net108Khai'') AS [Name]
        FROM [commerce].[Products]
        UNION SELECT N''Net108Khai''
    ) AS names;

    UPDATE p SET [SellerId] = s.[Id]
    FROM [commerce].[Products] AS p
    JOIN [commerce].[Sellers] AS s ON s.[Name] = COALESCE(NULLIF(LTRIM(RTRIM(p.[SellerName])), N''''), N''Net108Khai'');

    INSERT INTO [commerce].[Warehouses] ([Id], [SellerId], [Code], [Name], [IsDefault], [IsActive], [CreatedAt])
    SELECT NEWID(), s.[Id], N''DEF-'' + UPPER(REPLACE(CONVERT(nvarchar(36), s.[Id]), N''-'', N'''')), N''Kho mặc định'', 1, 1, SYSDATETIMEOFFSET()
    FROM [commerce].[Sellers] AS s;

    INSERT INTO [commerce].[WarehouseStocks] ([WarehouseId], [VariantId], [Quantity])
    SELECT w.[Id], v.[Id], v.[Stock]
    FROM [commerce].[ProductVariants] AS v
    JOIN [commerce].[Products] AS p ON p.[Id] = v.[ProductId]
    JOIN [commerce].[Warehouses] AS w ON w.[SellerId] = p.[SellerId] AND w.[IsDefault] = 1;

    INSERT INTO [commerce].[WarehouseMovements] ([Id], [WarehouseId], [VariantId], [Delta], [Reason], [CreatedAt])
    SELECT NEWID(), ws.[WarehouseId], ws.[VariantId], ws.[Quantity], N''opening_balance'', SYSDATETIMEOFFSET()
    FROM [commerce].[WarehouseStocks] AS ws WHERE ws.[Quantity] > 0;');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130062115_WarehouseBalances'
)
BEGIN
    ALTER TABLE [commerce].[Products] ADD CONSTRAINT [FK_Products_Sellers_SellerId] FOREIGN KEY ([SellerId]) REFERENCES [commerce].[Sellers] ([Id]) ON DELETE NO ACTION;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130062115_WarehouseBalances'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261130062115_WarehouseBalances', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130064047_WarehouseSuppliers'
)
BEGIN
    CREATE TABLE [commerce].[WarehouseSuppliers] (
        [Id] uniqueidentifier NOT NULL,
        [SellerId] uniqueidentifier NOT NULL,
        [Code] nvarchar(40) NOT NULL,
        [Name] nvarchar(150) NOT NULL,
        [Phone] nvarchar(30) NULL,
        [Email] nvarchar(254) NULL,
        [IsActive] bit NOT NULL,
        [CreatedAt] datetimeoffset NOT NULL,
        CONSTRAINT [PK_WarehouseSuppliers] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_WarehouseSuppliers_Sellers_SellerId] FOREIGN KEY ([SellerId]) REFERENCES [commerce].[Sellers] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130064047_WarehouseSuppliers'
)
BEGIN
    CREATE UNIQUE INDEX [IX_WarehouseSuppliers_SellerId_Code] ON [commerce].[WarehouseSuppliers] ([SellerId], [Code]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130064047_WarehouseSuppliers'
)
BEGIN
    CREATE INDEX [IX_WarehouseSuppliers_SellerId_Name] ON [commerce].[WarehouseSuppliers] ([SellerId], [Name]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130064047_WarehouseSuppliers'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261130064047_WarehouseSuppliers', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130064536_WarehouseUserGrants'
)
BEGIN
    CREATE TABLE [commerce].[WarehouseUserGrants] (
        [WarehouseId] uniqueidentifier NOT NULL,
        [UserId] nvarchar(128) NOT NULL,
        [GrantedAt] datetimeoffset NOT NULL,
        [GrantedByUserId] nvarchar(128) NOT NULL,
        CONSTRAINT [PK_WarehouseUserGrants] PRIMARY KEY ([WarehouseId], [UserId]),
        CONSTRAINT [FK_WarehouseUserGrants_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_WarehouseUserGrants_Warehouses_WarehouseId] FOREIGN KEY ([WarehouseId]) REFERENCES [commerce].[Warehouses] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130064536_WarehouseUserGrants'
)
BEGIN
    CREATE INDEX [IX_WarehouseUserGrants_UserId] ON [commerce].[WarehouseUserGrants] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130064536_WarehouseUserGrants'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261130064536_WarehouseUserGrants', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130123954_SellerScopedSku'
)
BEGIN
    IF EXISTS (SELECT 1 FROM [commerce].[Products] WHERE [SellerId] IS NULL) THROW 51001, 'Assign a seller to every existing product before migrating SKU scope.', 1;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130123954_SellerScopedSku'
)
BEGIN
    DROP INDEX [IX_ProductVariants_Sku] ON [commerce].[ProductVariants];
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130123954_SellerScopedSku'
)
BEGIN
    ALTER TABLE [commerce].[ProductVariants] ADD [SellerId] uniqueidentifier NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130123954_SellerScopedSku'
)
BEGIN
    EXEC(N'UPDATE v SET [SellerId] = p.[SellerId] FROM [commerce].[ProductVariants] v JOIN [commerce].[Products] p ON p.[Id] = v.[ProductId];');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130123954_SellerScopedSku'
)
BEGIN
    DECLARE @var1 nvarchar(max);
    SELECT @var1 = QUOTENAME([d].[name])
    FROM [sys].[default_constraints] [d]
    INNER JOIN [sys].[columns] [c] ON [d].[parent_column_id] = [c].[column_id] AND [d].[parent_object_id] = [c].[object_id]
    WHERE ([d].[parent_object_id] = OBJECT_ID(N'[commerce].[ProductVariants]') AND [c].[name] = N'SellerId');
    IF @var1 IS NOT NULL EXEC(N'ALTER TABLE [commerce].[ProductVariants] DROP CONSTRAINT ' + @var1 + ';');
    ALTER TABLE [commerce].[ProductVariants] ALTER COLUMN [SellerId] uniqueidentifier NOT NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130123954_SellerScopedSku'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ProductVariants_SellerId_Sku] ON [commerce].[ProductVariants] ([SellerId], [Sku]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130123954_SellerScopedSku'
)
BEGIN
    ALTER TABLE [commerce].[ProductVariants] ADD CONSTRAINT [FK_ProductVariants_Sellers_SellerId] FOREIGN KEY ([SellerId]) REFERENCES [commerce].[Sellers] ([Id]) ON DELETE NO ACTION;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130123954_SellerScopedSku'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261130123954_SellerScopedSku', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130125708_CheckoutQuoteSnapshots'
)
BEGIN
    CREATE TABLE [commerce].[CheckoutQuotes] (
        [Id] uniqueidentifier NOT NULL,
        [UserId] nvarchar(128) NOT NULL,
        [CartId] uniqueidentifier NOT NULL,
        [CartUpdatedAt] datetimeoffset NOT NULL,
        [CreatedAt] datetimeoffset NOT NULL,
        [ExpiresAt] datetimeoffset NOT NULL,
        [AddressSelectionKey] nvarchar(80) NOT NULL,
        [RecipientName] nvarchar(100) NOT NULL,
        [Phone] nvarchar(16) NOT NULL,
        [AddressLine] nvarchar(250) NOT NULL,
        [Ward] nvarchar(100) NULL,
        [District] nvarchar(100) NOT NULL,
        [City] nvarchar(100) NOT NULL,
        [SubtotalVnd] bigint NOT NULL,
        [ShippingVnd] bigint NOT NULL,
        [TotalVnd] bigint NOT NULL,
        CONSTRAINT [PK_CheckoutQuotes] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_CheckoutQuotes_Amounts] CHECK ([SubtotalVnd] >= 0 AND [ShippingVnd] >= 0 AND [TotalVnd] = [SubtotalVnd] + [ShippingVnd]),
        CONSTRAINT [CK_CheckoutQuotes_Expiry] CHECK ([ExpiresAt] > [CreatedAt]),
        CONSTRAINT [FK_CheckoutQuotes_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_CheckoutQuotes_Carts_CartId] FOREIGN KEY ([CartId]) REFERENCES [commerce].[Carts] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130125708_CheckoutQuoteSnapshots'
)
BEGIN
    CREATE TABLE [commerce].[CheckoutQuoteLines] (
        [QuoteId] uniqueidentifier NOT NULL,
        [VariantId] uniqueidentifier NOT NULL,
        [SellerId] uniqueidentifier NOT NULL,
        [Sku] nvarchar(80) NOT NULL,
        [ProductName] nvarchar(200) NOT NULL,
        [VariantName] nvarchar(150) NOT NULL,
        [Quantity] int NOT NULL,
        [UnitPriceVnd] bigint NOT NULL,
        CONSTRAINT [PK_CheckoutQuoteLines] PRIMARY KEY ([QuoteId], [VariantId]),
        CONSTRAINT [CK_CheckoutQuoteLines_Price] CHECK ([UnitPriceVnd] >= 0),
        CONSTRAINT [CK_CheckoutQuoteLines_Quantity] CHECK ([Quantity] > 0),
        CONSTRAINT [FK_CheckoutQuoteLines_CheckoutQuotes_QuoteId] FOREIGN KEY ([QuoteId]) REFERENCES [commerce].[CheckoutQuotes] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_CheckoutQuoteLines_ProductVariants_VariantId] FOREIGN KEY ([VariantId]) REFERENCES [commerce].[ProductVariants] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_CheckoutQuoteLines_Sellers_SellerId] FOREIGN KEY ([SellerId]) REFERENCES [commerce].[Sellers] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130125708_CheckoutQuoteSnapshots'
)
BEGIN
    CREATE TABLE [commerce].[CheckoutQuoteParcels] (
        [Id] uniqueidentifier NOT NULL,
        [QuoteId] uniqueidentifier NOT NULL,
        [SellerId] uniqueidentifier NOT NULL,
        [WarehouseId] uniqueidentifier NOT NULL,
        [Quantity] int NOT NULL,
        [ShippingVnd] bigint NOT NULL,
        CONSTRAINT [PK_CheckoutQuoteParcels] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_CheckoutQuoteParcels_Quantity] CHECK ([Quantity] > 0 AND [ShippingVnd] >= 0),
        CONSTRAINT [FK_CheckoutQuoteParcels_CheckoutQuotes_QuoteId] FOREIGN KEY ([QuoteId]) REFERENCES [commerce].[CheckoutQuotes] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_CheckoutQuoteParcels_Sellers_SellerId] FOREIGN KEY ([SellerId]) REFERENCES [commerce].[Sellers] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_CheckoutQuoteParcels_Warehouses_WarehouseId] FOREIGN KEY ([WarehouseId]) REFERENCES [commerce].[Warehouses] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130125708_CheckoutQuoteSnapshots'
)
BEGIN
    CREATE INDEX [IX_CheckoutQuoteLines_SellerId] ON [commerce].[CheckoutQuoteLines] ([SellerId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130125708_CheckoutQuoteSnapshots'
)
BEGIN
    CREATE INDEX [IX_CheckoutQuoteLines_VariantId] ON [commerce].[CheckoutQuoteLines] ([VariantId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130125708_CheckoutQuoteSnapshots'
)
BEGIN
    CREATE UNIQUE INDEX [IX_CheckoutQuoteParcels_QuoteId_WarehouseId] ON [commerce].[CheckoutQuoteParcels] ([QuoteId], [WarehouseId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130125708_CheckoutQuoteSnapshots'
)
BEGIN
    CREATE INDEX [IX_CheckoutQuoteParcels_SellerId] ON [commerce].[CheckoutQuoteParcels] ([SellerId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130125708_CheckoutQuoteSnapshots'
)
BEGIN
    CREATE INDEX [IX_CheckoutQuoteParcels_WarehouseId] ON [commerce].[CheckoutQuoteParcels] ([WarehouseId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130125708_CheckoutQuoteSnapshots'
)
BEGIN
    CREATE INDEX [IX_CheckoutQuotes_CartId] ON [commerce].[CheckoutQuotes] ([CartId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130125708_CheckoutQuoteSnapshots'
)
BEGIN
    CREATE INDEX [IX_CheckoutQuotes_UserId_ExpiresAt] ON [commerce].[CheckoutQuotes] ([UserId], [ExpiresAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130125708_CheckoutQuoteSnapshots'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261130125708_CheckoutQuoteSnapshots', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130130815_CheckoutBatches'
)
BEGIN
    ALTER TABLE [commerce].[Orders] ADD [CheckoutBatchId] uniqueidentifier NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130130815_CheckoutBatches'
)
BEGIN
    ALTER TABLE [commerce].[Orders] ADD [SellerId] uniqueidentifier NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130130815_CheckoutBatches'
)
BEGIN
    EXEC(N'UPDATE o SET SellerId = s.SellerId
    FROM [commerce].[Orders] o
    JOIN (
        SELECT oi.OrderId, CONVERT(uniqueidentifier, MIN(CONVERT(nvarchar(36), p.SellerId))) AS SellerId
        FROM [commerce].[OrderItems] oi
        JOIN [commerce].[ProductVariants] v ON v.Id = oi.VariantId
        JOIN [commerce].[Products] p ON p.Id = v.ProductId
        GROUP BY oi.OrderId
        HAVING COUNT(DISTINCT p.SellerId) = 1
    ) s ON s.OrderId = o.Id;');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130130815_CheckoutBatches'
)
BEGIN
    CREATE TABLE [commerce].[CheckoutBatches] (
        [Id] uniqueidentifier NOT NULL,
        [UserId] nvarchar(128) NOT NULL,
        [QuoteId] uniqueidentifier NOT NULL,
        [IdempotencyKey] nvarchar(100) NOT NULL,
        [PaymentMethod] nvarchar(32) NOT NULL,
        [TotalVnd] bigint NOT NULL,
        [CreatedAt] datetimeoffset NOT NULL,
        CONSTRAINT [PK_CheckoutBatches] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_CheckoutBatches_Total] CHECK ([TotalVnd] >= 0),
        CONSTRAINT [FK_CheckoutBatches_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_CheckoutBatches_CheckoutQuotes_QuoteId] FOREIGN KEY ([QuoteId]) REFERENCES [commerce].[CheckoutQuotes] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130130815_CheckoutBatches'
)
BEGIN
    CREATE INDEX [IX_Orders_CheckoutBatchId] ON [commerce].[Orders] ([CheckoutBatchId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130130815_CheckoutBatches'
)
BEGIN
    CREATE INDEX [IX_Orders_SellerId] ON [commerce].[Orders] ([SellerId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130130815_CheckoutBatches'
)
BEGIN
    CREATE UNIQUE INDEX [IX_CheckoutBatches_QuoteId] ON [commerce].[CheckoutBatches] ([QuoteId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130130815_CheckoutBatches'
)
BEGIN
    CREATE UNIQUE INDEX [IX_CheckoutBatches_UserId_IdempotencyKey] ON [commerce].[CheckoutBatches] ([UserId], [IdempotencyKey]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130130815_CheckoutBatches'
)
BEGIN
    ALTER TABLE [commerce].[Orders] ADD CONSTRAINT [FK_Orders_CheckoutBatches_CheckoutBatchId] FOREIGN KEY ([CheckoutBatchId]) REFERENCES [commerce].[CheckoutBatches] ([Id]) ON DELETE NO ACTION;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130130815_CheckoutBatches'
)
BEGIN
    ALTER TABLE [commerce].[Orders] ADD CONSTRAINT [FK_Orders_Sellers_SellerId] FOREIGN KEY ([SellerId]) REFERENCES [commerce].[Sellers] ([Id]) ON DELETE NO ACTION;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130130815_CheckoutBatches'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261130130815_CheckoutBatches', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130132103_ReadingSamples'
)
BEGIN
    CREATE TABLE [commerce].[ReadingSamples] (
        [ProductId] uniqueidentifier NOT NULL,
        [Slug] nvarchar(100) NOT NULL,
        [Title] nvarchar(200) NOT NULL,
        [Author] nvarchar(150) NOT NULL,
        [Source] nvarchar(500) NOT NULL,
        [RightsBasis] nvarchar(500) NOT NULL,
        [Status] nvarchar(20) NOT NULL,
        [ApprovedByUserId] nvarchar(128) NULL,
        [ApprovedAt] datetimeoffset NULL,
        [UpdatedAt] datetimeoffset NOT NULL,
        CONSTRAINT [PK_ReadingSamples] PRIMARY KEY ([ProductId]),
        CONSTRAINT [FK_ReadingSamples_AspNetUsers_ApprovedByUserId] FOREIGN KEY ([ApprovedByUserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_ReadingSamples_Products_ProductId] FOREIGN KEY ([ProductId]) REFERENCES [commerce].[Products] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130132103_ReadingSamples'
)
BEGIN
    CREATE TABLE [commerce].[ReadingChapters] (
        [ProductId] uniqueidentifier NOT NULL,
        [Number] int NOT NULL,
        [Title] nvarchar(200) NOT NULL,
        [Content] nvarchar(max) NOT NULL,
        CONSTRAINT [PK_ReadingChapters] PRIMARY KEY ([ProductId], [Number]),
        CONSTRAINT [CK_ReadingChapters_Number] CHECK ([Number] > 0),
        CONSTRAINT [FK_ReadingChapters_ReadingSamples_ProductId] FOREIGN KEY ([ProductId]) REFERENCES [commerce].[ReadingSamples] ([ProductId]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130132103_ReadingSamples'
)
BEGIN
    CREATE INDEX [IX_ReadingSamples_ApprovedByUserId] ON [commerce].[ReadingSamples] ([ApprovedByUserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130132103_ReadingSamples'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ReadingSamples_Slug] ON [commerce].[ReadingSamples] ([Slug]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130132103_ReadingSamples'
)
BEGIN
    CREATE INDEX [IX_ReadingSamples_Status_UpdatedAt] ON [commerce].[ReadingSamples] ([Status], [UpdatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130132103_ReadingSamples'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261130132103_ReadingSamples', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130132903_OrderShipments'
)
BEGIN
    CREATE TABLE [commerce].[Shipments] (
        [Id] uniqueidentifier NOT NULL,
        [OrderId] uniqueidentifier NOT NULL,
        [WarehouseId] uniqueidentifier NOT NULL,
        [Status] nvarchar(32) NOT NULL,
        [UpdatedAt] datetimeoffset NOT NULL,
        [DeliveredAt] datetimeoffset NULL,
        CONSTRAINT [PK_Shipments] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Shipments_Orders_OrderId] FOREIGN KEY ([OrderId]) REFERENCES [commerce].[Orders] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Shipments_Warehouses_WarehouseId] FOREIGN KEY ([WarehouseId]) REFERENCES [commerce].[Warehouses] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130132903_OrderShipments'
)
BEGIN
    CREATE TABLE [commerce].[ShipmentLines] (
        [ShipmentId] uniqueidentifier NOT NULL,
        [VariantId] uniqueidentifier NOT NULL,
        [Quantity] int NOT NULL,
        CONSTRAINT [PK_ShipmentLines] PRIMARY KEY ([ShipmentId], [VariantId]),
        CONSTRAINT [CK_ShipmentLines_Quantity] CHECK ([Quantity] > 0),
        CONSTRAINT [FK_ShipmentLines_ProductVariants_VariantId] FOREIGN KEY ([VariantId]) REFERENCES [commerce].[ProductVariants] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_ShipmentLines_Shipments_ShipmentId] FOREIGN KEY ([ShipmentId]) REFERENCES [commerce].[Shipments] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130132903_OrderShipments'
)
BEGIN
    CREATE INDEX [IX_ShipmentLines_VariantId] ON [commerce].[ShipmentLines] ([VariantId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130132903_OrderShipments'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Shipments_OrderId_WarehouseId] ON [commerce].[Shipments] ([OrderId], [WarehouseId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130132903_OrderShipments'
)
BEGIN
    CREATE INDEX [IX_Shipments_Status_UpdatedAt] ON [commerce].[Shipments] ([Status], [UpdatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130132903_OrderShipments'
)
BEGIN
    CREATE INDEX [IX_Shipments_WarehouseId] ON [commerce].[Shipments] ([WarehouseId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130132903_OrderShipments'
)
BEGIN
    INSERT INTO [commerce].[Shipments] (Id, OrderId, WarehouseId, Status, UpdatedAt, DeliveredAt)
    SELECT NEWID(), a.OrderId, a.WarehouseId, o.Status, o.CreatedAt, o.DeliveredAt
    FROM [commerce].[OrderStockAllocations] a
    JOIN [commerce].[Orders] o ON o.Id = a.OrderId
    GROUP BY a.OrderId, a.WarehouseId, o.Status, o.CreatedAt, o.DeliveredAt;

    INSERT INTO [commerce].[ShipmentLines] (ShipmentId, VariantId, Quantity)
    SELECT s.Id, a.VariantId, a.Quantity
    FROM [commerce].[OrderStockAllocations] a
    JOIN [commerce].[Shipments] s ON s.OrderId = a.OrderId AND s.WarehouseId = a.WarehouseId;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130132903_OrderShipments'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261130132903_OrderShipments', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130133332_CommerceOutbox'
)
BEGIN
    CREATE TABLE [commerce].[CommerceOutboxEvents] (
        [Id] uniqueidentifier NOT NULL,
        [Type] nvarchar(64) NOT NULL,
        [AggregateId] uniqueidentifier NOT NULL,
        [PayloadJson] nvarchar(4000) NOT NULL,
        [OccurredAt] datetimeoffset NOT NULL,
        [DispatchedAt] datetimeoffset NULL,
        [Attempts] int NOT NULL,
        [LastError] nvarchar(500) NULL,
        CONSTRAINT [PK_CommerceOutboxEvents] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_CommerceOutboxEvents_Attempts] CHECK ([Attempts] >= 0)
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130133332_CommerceOutbox'
)
BEGIN
    CREATE INDEX [IX_CommerceOutboxEvents_AggregateId_Type] ON [commerce].[CommerceOutboxEvents] ([AggregateId], [Type]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130133332_CommerceOutbox'
)
BEGIN
    CREATE INDEX [IX_CommerceOutboxEvents_DispatchedAt_OccurredAt] ON [commerce].[CommerceOutboxEvents] ([DispatchedAt], [OccurredAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130133332_CommerceOutbox'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261130133332_CommerceOutbox', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130133729_ReturnCases'
)
BEGIN
    CREATE TABLE [commerce].[ReturnCases] (
        [Id] uniqueidentifier NOT NULL,
        [OrderId] uniqueidentifier NOT NULL,
        [UserId] nvarchar(128) NOT NULL,
        [Reason] nvarchar(1000) NOT NULL,
        [Status] nvarchar(20) NOT NULL,
        [DecisionNote] nvarchar(1000) NULL,
        [DecidedByUserId] nvarchar(128) NULL,
        [CreatedAt] datetimeoffset NOT NULL,
        [DecidedAt] datetimeoffset NULL,
        CONSTRAINT [PK_ReturnCases] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_ReturnCases_AspNetUsers_DecidedByUserId] FOREIGN KEY ([DecidedByUserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_ReturnCases_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_ReturnCases_Orders_OrderId] FOREIGN KEY ([OrderId]) REFERENCES [commerce].[Orders] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130133729_ReturnCases'
)
BEGIN
    CREATE TABLE [commerce].[ReturnLines] (
        [ReturnCaseId] uniqueidentifier NOT NULL,
        [VariantId] uniqueidentifier NOT NULL,
        [Quantity] int NOT NULL,
        CONSTRAINT [PK_ReturnLines] PRIMARY KEY ([ReturnCaseId], [VariantId]),
        CONSTRAINT [CK_ReturnLines_Quantity] CHECK ([Quantity] > 0),
        CONSTRAINT [FK_ReturnLines_ProductVariants_VariantId] FOREIGN KEY ([VariantId]) REFERENCES [commerce].[ProductVariants] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_ReturnLines_ReturnCases_ReturnCaseId] FOREIGN KEY ([ReturnCaseId]) REFERENCES [commerce].[ReturnCases] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130133729_ReturnCases'
)
BEGIN
    CREATE INDEX [IX_ReturnCases_DecidedByUserId] ON [commerce].[ReturnCases] ([DecidedByUserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130133729_ReturnCases'
)
BEGIN
    CREATE INDEX [IX_ReturnCases_OrderId_CreatedAt] ON [commerce].[ReturnCases] ([OrderId], [CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130133729_ReturnCases'
)
BEGIN
    CREATE INDEX [IX_ReturnCases_Status_CreatedAt] ON [commerce].[ReturnCases] ([Status], [CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130133729_ReturnCases'
)
BEGIN
    CREATE INDEX [IX_ReturnCases_UserId] ON [commerce].[ReturnCases] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130133729_ReturnCases'
)
BEGIN
    CREATE INDEX [IX_ReturnLines_VariantId] ON [commerce].[ReturnLines] ([VariantId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130133729_ReturnCases'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261130133729_ReturnCases', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130134209_KnowledgeDocuments'
)
BEGIN
    CREATE TABLE [commerce].[KnowledgeDocuments] (
        [Id] uniqueidentifier NOT NULL,
        [Title] nvarchar(200) NOT NULL,
        [Content] nvarchar(max) NOT NULL,
        [SourceUrl] nvarchar(500) NOT NULL,
        [Locale] nvarchar(10) NOT NULL,
        [Audience] nvarchar(20) NOT NULL,
        [Status] nvarchar(20) NOT NULL,
        [Version] int NOT NULL,
        [EffectiveFrom] datetimeoffset NOT NULL,
        [EffectiveUntil] datetimeoffset NULL,
        [ApprovedByUserId] nvarchar(128) NULL,
        [ApprovedAt] datetimeoffset NULL,
        [UpdatedAt] datetimeoffset NOT NULL,
        CONSTRAINT [PK_KnowledgeDocuments] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_KnowledgeDocuments_Version] CHECK ([Version] > 0),
        CONSTRAINT [FK_KnowledgeDocuments_AspNetUsers_ApprovedByUserId] FOREIGN KEY ([ApprovedByUserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130134209_KnowledgeDocuments'
)
BEGIN
    CREATE INDEX [IX_KnowledgeDocuments_ApprovedByUserId] ON [commerce].[KnowledgeDocuments] ([ApprovedByUserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130134209_KnowledgeDocuments'
)
BEGIN
    CREATE INDEX [IX_KnowledgeDocuments_Status_Audience_Locale_EffectiveFrom] ON [commerce].[KnowledgeDocuments] ([Status], [Audience], [Locale], [EffectiveFrom]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130134209_KnowledgeDocuments'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261130134209_KnowledgeDocuments', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201105724_CommerceNotifications'
)
BEGIN
    ALTER TABLE [commerce].[CommerceOutboxEvents] ADD [DeadLetteredAt] datetimeoffset NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201105724_CommerceNotifications'
)
BEGIN
    ALTER TABLE [commerce].[CommerceOutboxEvents] ADD [NextAttemptAt] datetimeoffset NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201105724_CommerceNotifications'
)
BEGIN
    CREATE TABLE [commerce].[CommerceNotifications] (
        [EventId] uniqueidentifier NOT NULL,
        [UserId] nvarchar(128) NOT NULL,
        [OrderId] uniqueidentifier NOT NULL,
        [Type] nvarchar(64) NOT NULL,
        [OccurredAt] datetimeoffset NOT NULL,
        [ReadAt] datetimeoffset NULL,
        CONSTRAINT [PK_CommerceNotifications] PRIMARY KEY ([EventId]),
        CONSTRAINT [FK_CommerceNotifications_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_CommerceNotifications_CommerceOutboxEvents_EventId] FOREIGN KEY ([EventId]) REFERENCES [commerce].[CommerceOutboxEvents] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_CommerceNotifications_Orders_OrderId] FOREIGN KEY ([OrderId]) REFERENCES [commerce].[Orders] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201105724_CommerceNotifications'
)
BEGIN
    CREATE INDEX [IX_CommerceOutboxEvents_DispatchedAt_DeadLetteredAt_NextAttemptAt_OccurredAt] ON [commerce].[CommerceOutboxEvents] ([DispatchedAt], [DeadLetteredAt], [NextAttemptAt], [OccurredAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201105724_CommerceNotifications'
)
BEGIN
    CREATE INDEX [IX_CommerceNotifications_OrderId] ON [commerce].[CommerceNotifications] ([OrderId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201105724_CommerceNotifications'
)
BEGIN
    CREATE INDEX [IX_CommerceNotifications_UserId_OccurredAt] ON [commerce].[CommerceNotifications] ([UserId], [OccurredAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201105724_CommerceNotifications'
)
BEGIN
    CREATE INDEX [IX_CommerceNotifications_UserId_ReadAt] ON [commerce].[CommerceNotifications] ([UserId], [ReadAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201105724_CommerceNotifications'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261201105724_CommerceNotifications', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201110503_SellerApplications'
)
BEGIN
    CREATE TABLE [commerce].[SellerApplications] (
        [Id] uniqueidentifier NOT NULL,
        [UserId] nvarchar(128) NOT NULL,
        [SellerType] nvarchar(20) NOT NULL,
        [ShopName] nvarchar(150) NOT NULL,
        [ContactPhone] nvarchar(16) NOT NULL,
        [Status] nvarchar(20) NOT NULL,
        [SellerId] uniqueidentifier NULL,
        [ReviewedByUserId] nvarchar(128) NULL,
        [DecisionNote] nvarchar(500) NULL,
        [CreatedAt] datetimeoffset NOT NULL,
        [ReviewedAt] datetimeoffset NULL,
        CONSTRAINT [PK_SellerApplications] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_SellerApplications_AspNetUsers_ReviewedByUserId] FOREIGN KEY ([ReviewedByUserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_SellerApplications_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_SellerApplications_Sellers_SellerId] FOREIGN KEY ([SellerId]) REFERENCES [commerce].[Sellers] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201110503_SellerApplications'
)
BEGIN
    CREATE TABLE [commerce].[SellerMemberships] (
        [SellerId] uniqueidentifier NOT NULL,
        [UserId] nvarchar(128) NOT NULL,
        [Role] nvarchar(30) NOT NULL,
        [GrantedAt] datetimeoffset NOT NULL,
        CONSTRAINT [PK_SellerMemberships] PRIMARY KEY ([SellerId], [UserId]),
        CONSTRAINT [FK_SellerMemberships_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_SellerMemberships_Sellers_SellerId] FOREIGN KEY ([SellerId]) REFERENCES [commerce].[Sellers] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201110503_SellerApplications'
)
BEGIN
    CREATE INDEX [IX_SellerApplications_ReviewedByUserId] ON [commerce].[SellerApplications] ([ReviewedByUserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201110503_SellerApplications'
)
BEGIN
    CREATE INDEX [IX_SellerApplications_SellerId] ON [commerce].[SellerApplications] ([SellerId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201110503_SellerApplications'
)
BEGIN
    CREATE INDEX [IX_SellerApplications_Status_CreatedAt] ON [commerce].[SellerApplications] ([Status], [CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201110503_SellerApplications'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [IX_SellerApplications_UserId] ON [commerce].[SellerApplications] ([UserId]) WHERE [Status] = ''pending''');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201110503_SellerApplications'
)
BEGIN
    CREATE INDEX [IX_SellerMemberships_UserId] ON [commerce].[SellerMemberships] ([UserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201110503_SellerApplications'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261201110503_SellerApplications', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201112056_ProductVariantAttributes'
)
BEGIN
    CREATE TABLE [commerce].[ProductVariantAttributes] (
        [VariantId] uniqueidentifier NOT NULL,
        [Key] nvarchar(40) NOT NULL,
        [Value] nvarchar(120) NOT NULL,
        CONSTRAINT [PK_ProductVariantAttributes] PRIMARY KEY ([VariantId], [Key]),
        CONSTRAINT [FK_ProductVariantAttributes_ProductVariants_VariantId] FOREIGN KEY ([VariantId]) REFERENCES [commerce].[ProductVariants] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201112056_ProductVariantAttributes'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261201112056_ProductVariantAttributes', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202012029_KnowledgeRevisions'
)
BEGIN
    CREATE TABLE [commerce].[KnowledgeRevisions] (
        [Id] uniqueidentifier NOT NULL,
        [DocumentId] uniqueidentifier NOT NULL,
        [Version] int NOT NULL,
        [Action] nvarchar(20) NOT NULL,
        [SnapshotJson] nvarchar(max) NOT NULL,
        [ActorUserId] nvarchar(128) NULL,
        [RecordedAt] datetimeoffset NOT NULL,
        CONSTRAINT [PK_KnowledgeRevisions] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_KnowledgeRevisions_Json] CHECK (ISJSON([SnapshotJson]) = 1),
        CONSTRAINT [FK_KnowledgeRevisions_AspNetUsers_ActorUserId] FOREIGN KEY ([ActorUserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_KnowledgeRevisions_KnowledgeDocuments_DocumentId] FOREIGN KEY ([DocumentId]) REFERENCES [commerce].[KnowledgeDocuments] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202012029_KnowledgeRevisions'
)
BEGIN
    CREATE INDEX [IX_KnowledgeRevisions_ActorUserId] ON [commerce].[KnowledgeRevisions] ([ActorUserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202012029_KnowledgeRevisions'
)
BEGIN
    CREATE INDEX [IX_KnowledgeRevisions_DocumentId_RecordedAt_Id] ON [commerce].[KnowledgeRevisions] ([DocumentId], [RecordedAt], [Id]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202012029_KnowledgeRevisions'
)
BEGIN
    INSERT INTO [commerce].[KnowledgeRevisions]
        ([Id], [DocumentId], [Version], [Action], [SnapshotJson], [ActorUserId], [RecordedAt])
    SELECT NEWID(), d.[Id], d.[Version], 'baseline',
        (SELECT d.[Id] AS id, d.[Title] AS title, d.[Content] AS content,
            d.[SourceUrl] AS sourceUrl, d.[Locale] AS locale, d.[Audience] AS audience,
            d.[Status] AS status, d.[Version] AS version, d.[EffectiveFrom] AS effectiveFrom,
            d.[EffectiveUntil] AS effectiveUntil, d.[ApprovedByUserId] AS approvedByUserId,
            d.[ApprovedAt] AS approvedAt, d.[UpdatedAt] AS updatedAt
         FOR JSON PATH, INCLUDE_NULL_VALUES, WITHOUT_ARRAY_WRAPPER),
        NULL, SYSDATETIMEOFFSET()
    FROM [commerce].[KnowledgeDocuments] d;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202012029_KnowledgeRevisions'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261202012029_KnowledgeRevisions', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202013237_StockDocuments'
)
BEGIN
    ALTER TABLE [commerce].[WarehouseMovements] ADD [StockDocumentId] uniqueidentifier NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202013237_StockDocuments'
)
BEGIN
    ALTER TABLE [commerce].[InventoryMovements] ADD [StockDocumentId] uniqueidentifier NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202013237_StockDocuments'
)
BEGIN
    CREATE TABLE [commerce].[StockDocuments] (
        [Id] uniqueidentifier NOT NULL,
        [WarehouseId] uniqueidentifier NOT NULL,
        [SupplierId] uniqueidentifier NULL,
        [Type] nvarchar(20) NOT NULL,
        [Status] nvarchar(20) NOT NULL,
        [Reason] nvarchar(200) NOT NULL,
        [CreatedByUserId] nvarchar(128) NOT NULL,
        [PostedByUserId] nvarchar(128) NULL,
        [CreatedAt] datetimeoffset NOT NULL,
        [PostedAt] datetimeoffset NULL,
        [CancelledAt] datetimeoffset NULL,
        CONSTRAINT [PK_StockDocuments] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_StockDocuments_Status] CHECK ([Status] IN ('draft','posted','cancelled')),
        CONSTRAINT [CK_StockDocuments_Type] CHECK ([Type] IN ('receipt','issue')),
        CONSTRAINT [FK_StockDocuments_AspNetUsers_CreatedByUserId] FOREIGN KEY ([CreatedByUserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_StockDocuments_AspNetUsers_PostedByUserId] FOREIGN KEY ([PostedByUserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_StockDocuments_WarehouseSuppliers_SupplierId] FOREIGN KEY ([SupplierId]) REFERENCES [commerce].[WarehouseSuppliers] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_StockDocuments_Warehouses_WarehouseId] FOREIGN KEY ([WarehouseId]) REFERENCES [commerce].[Warehouses] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202013237_StockDocuments'
)
BEGIN
    CREATE TABLE [commerce].[StockDocumentLines] (
        [DocumentId] uniqueidentifier NOT NULL,
        [VariantId] uniqueidentifier NOT NULL,
        [Sku] nvarchar(80) NOT NULL,
        [Quantity] int NOT NULL,
        CONSTRAINT [PK_StockDocumentLines] PRIMARY KEY ([DocumentId], [VariantId]),
        CONSTRAINT [CK_StockDocumentLines_Quantity] CHECK ([Quantity] BETWEEN 1 AND 100000),
        CONSTRAINT [FK_StockDocumentLines_ProductVariants_VariantId] FOREIGN KEY ([VariantId]) REFERENCES [commerce].[ProductVariants] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_StockDocumentLines_StockDocuments_DocumentId] FOREIGN KEY ([DocumentId]) REFERENCES [commerce].[StockDocuments] ([Id]) ON DELETE CASCADE
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202013237_StockDocuments'
)
BEGIN
    CREATE INDEX [IX_WarehouseMovements_StockDocumentId] ON [commerce].[WarehouseMovements] ([StockDocumentId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202013237_StockDocuments'
)
BEGIN
    CREATE INDEX [IX_InventoryMovements_StockDocumentId] ON [commerce].[InventoryMovements] ([StockDocumentId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202013237_StockDocuments'
)
BEGIN
    CREATE INDEX [IX_StockDocumentLines_VariantId] ON [commerce].[StockDocumentLines] ([VariantId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202013237_StockDocuments'
)
BEGIN
    CREATE INDEX [IX_StockDocuments_CreatedByUserId] ON [commerce].[StockDocuments] ([CreatedByUserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202013237_StockDocuments'
)
BEGIN
    CREATE INDEX [IX_StockDocuments_PostedByUserId] ON [commerce].[StockDocuments] ([PostedByUserId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202013237_StockDocuments'
)
BEGIN
    CREATE INDEX [IX_StockDocuments_SupplierId] ON [commerce].[StockDocuments] ([SupplierId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202013237_StockDocuments'
)
BEGIN
    CREATE INDEX [IX_StockDocuments_WarehouseId_CreatedAt_Id] ON [commerce].[StockDocuments] ([WarehouseId], [CreatedAt], [Id]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202013237_StockDocuments'
)
BEGIN
    ALTER TABLE [commerce].[InventoryMovements] ADD CONSTRAINT [FK_InventoryMovements_StockDocuments_StockDocumentId] FOREIGN KEY ([StockDocumentId]) REFERENCES [commerce].[StockDocuments] ([Id]) ON DELETE NO ACTION;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202013237_StockDocuments'
)
BEGIN
    ALTER TABLE [commerce].[WarehouseMovements] ADD CONSTRAINT [FK_WarehouseMovements_StockDocuments_StockDocumentId] FOREIGN KEY ([StockDocumentId]) REFERENCES [commerce].[StockDocuments] ([Id]) ON DELETE NO ACTION;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202013237_StockDocuments'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261202013237_StockDocuments', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202014548_EmailCodeChallenges'
)
BEGIN
    CREATE TABLE [commerce].[EmailCodeChallenges] (
        [Id] uniqueidentifier NOT NULL,
        [UserId] nvarchar(128) NOT NULL,
        [Purpose] nvarchar(30) NOT NULL,
        [CodeHash] nvarchar(64) NOT NULL,
        [ProtectedSecret] nvarchar(4000) NOT NULL,
        [ProtectedToken] nvarchar(4000) NOT NULL,
        [Attempts] int NOT NULL,
        [CreatedAt] datetimeoffset NOT NULL,
        [ExpiresAt] datetimeoffset NOT NULL,
        [ConsumedAt] datetimeoffset NULL,
        CONSTRAINT [PK_EmailCodeChallenges] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_EmailCodeChallenges_Attempts] CHECK ([Attempts] BETWEEN 0 AND 5),
        CONSTRAINT [FK_EmailCodeChallenges_AspNetUsers_UserId] FOREIGN KEY ([UserId]) REFERENCES [commerce].[AspNetUsers] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202014548_EmailCodeChallenges'
)
BEGIN
    CREATE INDEX [IX_EmailCodeChallenges_ExpiresAt] ON [commerce].[EmailCodeChallenges] ([ExpiresAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202014548_EmailCodeChallenges'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [IX_EmailCodeChallenges_UserId_Purpose] ON [commerce].[EmailCodeChallenges] ([UserId], [Purpose]) WHERE [ConsumedAt] IS NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202014548_EmailCodeChallenges'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261202014548_EmailCodeChallenges', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202020634_AiInvocations'
)
BEGIN
    CREATE TABLE [commerce].[AiInvocations] (
        [Id] uniqueidentifier NOT NULL,
        [TraceId] nvarchar(128) NOT NULL,
        [PromptVersion] nvarchar(64) NOT NULL,
        [Model] nvarchar(128) NOT NULL,
        [StartedAt] datetimeoffset NOT NULL,
        [CompletedAt] datetimeoffset NULL,
        [DurationMs] bigint NULL,
        [StatusCode] int NULL,
        [ErrorCode] nvarchar(64) NULL,
        [UsageStatus] nvarchar(20) NOT NULL,
        [InputTokens] int NULL,
        [OutputTokens] int NULL,
        [TotalTokens] int NULL,
        CONSTRAINT [PK_AiInvocations] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_AiInvocations_Duration] CHECK ([DurationMs] IS NULL OR [DurationMs]>=0),
        CONSTRAINT [CK_AiInvocations_Tokens] CHECK (([InputTokens] IS NULL OR [InputTokens]>=0) AND ([OutputTokens] IS NULL OR [OutputTokens]>=0) AND ([TotalTokens] IS NULL OR [TotalTokens]>=0))
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202020634_AiInvocations'
)
BEGIN
    CREATE INDEX [IX_AiInvocations_StartedAt_Id] ON [commerce].[AiInvocations] ([StartedAt], [Id]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202020634_AiInvocations'
)
BEGIN
    CREATE INDEX [IX_AiInvocations_TraceId] ON [commerce].[AiInvocations] ([TraceId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202020634_AiInvocations'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261202020634_AiInvocations', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202060212_WarehouseTransfers'
)
BEGIN
    ALTER TABLE [commerce].[WarehouseMovements] ADD [WarehouseTransferId] uniqueidentifier NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202060212_WarehouseTransfers'
)
BEGIN
    CREATE TABLE [commerce].[WarehouseTransfers] (
        [Id] uniqueidentifier NOT NULL,
        [VariantId] uniqueidentifier NOT NULL,
        [FromWarehouseId] uniqueidentifier NOT NULL,
        [ToWarehouseId] uniqueidentifier NOT NULL,
        [Quantity] int NOT NULL,
        [GlobalStock] int NOT NULL,
        [Reason] nvarchar(190) NOT NULL,
        [ActorUserId] nvarchar(128) NOT NULL,
        [CreatedAt] datetimeoffset NOT NULL,
        CONSTRAINT [PK_WarehouseTransfers] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_WarehouseTransfers_GlobalStock] CHECK ([GlobalStock] >= 0),
        CONSTRAINT [CK_WarehouseTransfers_Quantity] CHECK ([Quantity] BETWEEN 1 AND 100000),
        CONSTRAINT [CK_WarehouseTransfers_Warehouses] CHECK ([FromWarehouseId] <> [ToWarehouseId]),
        CONSTRAINT [FK_WarehouseTransfers_ProductVariants_VariantId] FOREIGN KEY ([VariantId]) REFERENCES [commerce].[ProductVariants] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_WarehouseTransfers_Warehouses_FromWarehouseId] FOREIGN KEY ([FromWarehouseId]) REFERENCES [commerce].[Warehouses] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_WarehouseTransfers_Warehouses_ToWarehouseId] FOREIGN KEY ([ToWarehouseId]) REFERENCES [commerce].[Warehouses] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202060212_WarehouseTransfers'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [IX_WarehouseMovements_WarehouseTransferId_WarehouseId] ON [commerce].[WarehouseMovements] ([WarehouseTransferId], [WarehouseId]) WHERE [WarehouseTransferId] IS NOT NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202060212_WarehouseTransfers'
)
BEGIN
    CREATE INDEX [IX_WarehouseTransfers_FromWarehouseId_CreatedAt] ON [commerce].[WarehouseTransfers] ([FromWarehouseId], [CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202060212_WarehouseTransfers'
)
BEGIN
    CREATE INDEX [IX_WarehouseTransfers_ToWarehouseId_CreatedAt] ON [commerce].[WarehouseTransfers] ([ToWarehouseId], [CreatedAt]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202060212_WarehouseTransfers'
)
BEGIN
    CREATE INDEX [IX_WarehouseTransfers_VariantId] ON [commerce].[WarehouseTransfers] ([VariantId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202060212_WarehouseTransfers'
)
BEGIN
    ALTER TABLE [commerce].[WarehouseMovements] ADD CONSTRAINT [FK_WarehouseMovements_WarehouseTransfers_WarehouseTransferId] FOREIGN KEY ([WarehouseTransferId]) REFERENCES [commerce].[WarehouseTransfers] ([Id]) ON DELETE NO ACTION;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261202060212_WarehouseTransfers'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261202060212_WarehouseTransfers', N'10.0.14');
END;

COMMIT;
GO

