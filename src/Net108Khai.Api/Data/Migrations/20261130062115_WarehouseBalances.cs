using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Net108Khai.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class WarehouseBalances : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "SellerId",
                schema: "commerce",
                table: "Products",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Sellers",
                schema: "commerce",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Sellers", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Warehouses",
                schema: "commerce",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SellerId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Code = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                    Name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    IsDefault = table.Column<bool>(type: "bit", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Warehouses", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Warehouses_Sellers_SellerId",
                        column: x => x.SellerId,
                        principalSchema: "commerce",
                        principalTable: "Sellers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "OrderStockAllocations",
                schema: "commerce",
                columns: table => new
                {
                    OrderId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    VariantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    WarehouseId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Quantity = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OrderStockAllocations", x => new { x.OrderId, x.VariantId, x.WarehouseId });
                    table.CheckConstraint("CK_OrderStockAllocations_Quantity", "[Quantity] > 0");
                    table.ForeignKey(
                        name: "FK_OrderStockAllocations_Orders_OrderId",
                        column: x => x.OrderId,
                        principalSchema: "commerce",
                        principalTable: "Orders",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_OrderStockAllocations_ProductVariants_VariantId",
                        column: x => x.VariantId,
                        principalSchema: "commerce",
                        principalTable: "ProductVariants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_OrderStockAllocations_Warehouses_WarehouseId",
                        column: x => x.WarehouseId,
                        principalSchema: "commerce",
                        principalTable: "Warehouses",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "WarehouseMovements",
                schema: "commerce",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    WarehouseId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    VariantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Delta = table.Column<int>(type: "int", nullable: false),
                    Reason = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    OrderId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    ActorUserId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WarehouseMovements", x => x.Id);
                    table.CheckConstraint("CK_WarehouseMovements_Delta", "[Delta] <> 0");
                    table.ForeignKey(
                        name: "FK_WarehouseMovements_ProductVariants_VariantId",
                        column: x => x.VariantId,
                        principalSchema: "commerce",
                        principalTable: "ProductVariants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_WarehouseMovements_Warehouses_WarehouseId",
                        column: x => x.WarehouseId,
                        principalSchema: "commerce",
                        principalTable: "Warehouses",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "WarehouseStocks",
                schema: "commerce",
                columns: table => new
                {
                    WarehouseId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    VariantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Quantity = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WarehouseStocks", x => new { x.WarehouseId, x.VariantId });
                    table.CheckConstraint("CK_WarehouseStocks_Quantity", "[Quantity] >= 0");
                    table.ForeignKey(
                        name: "FK_WarehouseStocks_ProductVariants_VariantId",
                        column: x => x.VariantId,
                        principalSchema: "commerce",
                        principalTable: "ProductVariants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_WarehouseStocks_Warehouses_WarehouseId",
                        column: x => x.WarehouseId,
                        principalSchema: "commerce",
                        principalTable: "Warehouses",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Products_SellerId",
                schema: "commerce",
                table: "Products",
                column: "SellerId");

            migrationBuilder.CreateIndex(
                name: "IX_OrderStockAllocations_VariantId_WarehouseId",
                schema: "commerce",
                table: "OrderStockAllocations",
                columns: new[] { "VariantId", "WarehouseId" });

            migrationBuilder.CreateIndex(
                name: "IX_OrderStockAllocations_WarehouseId",
                schema: "commerce",
                table: "OrderStockAllocations",
                column: "WarehouseId");

            migrationBuilder.CreateIndex(
                name: "IX_Sellers_Name",
                schema: "commerce",
                table: "Sellers",
                column: "Name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WarehouseMovements_VariantId",
                schema: "commerce",
                table: "WarehouseMovements",
                column: "VariantId");

            migrationBuilder.CreateIndex(
                name: "IX_WarehouseMovements_WarehouseId_VariantId_CreatedAt",
                schema: "commerce",
                table: "WarehouseMovements",
                columns: new[] { "WarehouseId", "VariantId", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_Warehouses_Code",
                schema: "commerce",
                table: "Warehouses",
                column: "Code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Warehouses_SellerId",
                schema: "commerce",
                table: "Warehouses",
                column: "SellerId",
                unique: true,
                filter: "[IsDefault] = 1");

            migrationBuilder.CreateIndex(
                name: "IX_WarehouseStocks_VariantId",
                schema: "commerce",
                table: "WarehouseStocks",
                column: "VariantId");

            // Existing SKU stock is assigned to one default warehouse per seller.
            const string backfill = """
                INSERT INTO [commerce].[Sellers] ([Id], [Name], [IsActive], [CreatedAt])
                SELECT NEWID(), names.[Name], 1, SYSDATETIMEOFFSET()
                FROM (
                    SELECT DISTINCT COALESCE(NULLIF(LTRIM(RTRIM([SellerName])), N''), N'Net108Khai') AS [Name]
                    FROM [commerce].[Products]
                    UNION SELECT N'Net108Khai'
                ) AS names;

                UPDATE p SET [SellerId] = s.[Id]
                FROM [commerce].[Products] AS p
                JOIN [commerce].[Sellers] AS s ON s.[Name] = COALESCE(NULLIF(LTRIM(RTRIM(p.[SellerName])), N''), N'Net108Khai');

                INSERT INTO [commerce].[Warehouses] ([Id], [SellerId], [Code], [Name], [IsDefault], [IsActive], [CreatedAt])
                SELECT NEWID(), s.[Id], N'DEF-' + UPPER(REPLACE(CONVERT(nvarchar(36), s.[Id]), N'-', N'')), N'Kho mặc định', 1, 1, SYSDATETIMEOFFSET()
                FROM [commerce].[Sellers] AS s;

                INSERT INTO [commerce].[WarehouseStocks] ([WarehouseId], [VariantId], [Quantity])
                SELECT w.[Id], v.[Id], v.[Stock]
                FROM [commerce].[ProductVariants] AS v
                JOIN [commerce].[Products] AS p ON p.[Id] = v.[ProductId]
                JOIN [commerce].[Warehouses] AS w ON w.[SellerId] = p.[SellerId] AND w.[IsDefault] = 1;

                INSERT INTO [commerce].[WarehouseMovements] ([Id], [WarehouseId], [VariantId], [Delta], [Reason], [CreatedAt])
                SELECT NEWID(), ws.[WarehouseId], ws.[VariantId], ws.[Quantity], N'opening_balance', SYSDATETIMEOFFSET()
                FROM [commerce].[WarehouseStocks] AS ws WHERE ws.[Quantity] > 0;
                """;
            // Defer binding of newly added columns when EF emits one idempotent SQL batch.
            migrationBuilder.Sql("EXEC(N'" + backfill.Replace("'", "''") + "');");

            migrationBuilder.AddForeignKey(
                name: "FK_Products_Sellers_SellerId",
                schema: "commerce",
                table: "Products",
                column: "SellerId",
                principalSchema: "commerce",
                principalTable: "Sellers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Products_Sellers_SellerId",
                schema: "commerce",
                table: "Products");

            migrationBuilder.DropTable(
                name: "OrderStockAllocations",
                schema: "commerce");

            migrationBuilder.DropTable(
                name: "WarehouseMovements",
                schema: "commerce");

            migrationBuilder.DropTable(
                name: "WarehouseStocks",
                schema: "commerce");

            migrationBuilder.DropTable(
                name: "Warehouses",
                schema: "commerce");

            migrationBuilder.DropTable(
                name: "Sellers",
                schema: "commerce");

            migrationBuilder.DropIndex(
                name: "IX_Products_SellerId",
                schema: "commerce",
                table: "Products");

            migrationBuilder.DropColumn(
                name: "SellerId",
                schema: "commerce",
                table: "Products");
        }
    }
}
