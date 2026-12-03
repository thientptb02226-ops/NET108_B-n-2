using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Net108Khai.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class StockLots : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "ExpiresAt",
                schema: "commerce",
                table: "StockDocumentLines",
                type: "datetimeoffset",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "LotCode",
                schema: "commerce",
                table: "StockDocumentLines",
                type: "nvarchar(80)",
                maxLength: 80,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "LotId",
                schema: "commerce",
                table: "StockDocumentLines",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "TracksExpiry",
                schema: "commerce",
                table: "ProductVariants",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.CreateTable(
                name: "StockLots",
                schema: "commerce",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    WarehouseId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    VariantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Code = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    ExpiresAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    Quantity = table.Column<int>(type: "int", nullable: false),
                    ReceivedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StockLots", x => x.Id);
                    table.CheckConstraint("CK_StockLots_Quantity", "[Quantity] >= 0");
                    table.ForeignKey(
                        name: "FK_StockLots_WarehouseStocks_WarehouseId_VariantId",
                        columns: x => new { x.WarehouseId, x.VariantId },
                        principalSchema: "commerce",
                        principalTable: "WarehouseStocks",
                        principalColumns: new[] { "WarehouseId", "VariantId" },
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "OrderLotAllocations",
                schema: "commerce",
                columns: table => new
                {
                    OrderId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    LotId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Quantity = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OrderLotAllocations", x => new { x.OrderId, x.LotId });
                    table.CheckConstraint("CK_OrderLotAllocations_Quantity", "[Quantity] > 0");
                    table.ForeignKey(
                        name: "FK_OrderLotAllocations_Orders_OrderId",
                        column: x => x.OrderId,
                        principalSchema: "commerce",
                        principalTable: "Orders",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_OrderLotAllocations_StockLots_LotId",
                        column: x => x.LotId,
                        principalSchema: "commerce",
                        principalTable: "StockLots",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "StockLotMovements",
                schema: "commerce",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    LotId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    WarehouseMovementId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Delta = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StockLotMovements", x => x.Id);
                    table.CheckConstraint("CK_StockLotMovements_Delta", "[Delta] <> 0");
                    table.ForeignKey(
                        name: "FK_StockLotMovements_StockLots_LotId",
                        column: x => x.LotId,
                        principalSchema: "commerce",
                        principalTable: "StockLots",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_StockLotMovements_WarehouseMovements_WarehouseMovementId",
                        column: x => x.WarehouseMovementId,
                        principalSchema: "commerce",
                        principalTable: "WarehouseMovements",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_StockDocumentLines_LotId",
                schema: "commerce",
                table: "StockDocumentLines",
                column: "LotId");

            migrationBuilder.CreateIndex(
                name: "IX_OrderLotAllocations_LotId",
                schema: "commerce",
                table: "OrderLotAllocations",
                column: "LotId");

            migrationBuilder.CreateIndex(
                name: "IX_StockLotMovements_LotId_WarehouseMovementId",
                schema: "commerce",
                table: "StockLotMovements",
                columns: new[] { "LotId", "WarehouseMovementId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_StockLotMovements_WarehouseMovementId",
                schema: "commerce",
                table: "StockLotMovements",
                column: "WarehouseMovementId");

            migrationBuilder.CreateIndex(
                name: "IX_StockLots_VariantId_ExpiresAt_Id",
                schema: "commerce",
                table: "StockLots",
                columns: new[] { "VariantId", "ExpiresAt", "Id" });

            migrationBuilder.CreateIndex(
                name: "IX_StockLots_WarehouseId_VariantId_Code",
                schema: "commerce",
                table: "StockLots",
                columns: new[] { "WarehouseId", "VariantId", "Code" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_StockDocumentLines_StockLots_LotId",
                schema: "commerce",
                table: "StockDocumentLines",
                column: "LotId",
                principalSchema: "commerce",
                principalTable: "StockLots",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                IF EXISTS (SELECT 1 FROM [commerce].[StockLots]) OR
                   EXISTS (SELECT 1 FROM [commerce].[ProductVariants] WHERE [TracksExpiry]=1)
                    THROW 51094, 'Expiry-tracked stock exists. Restore a verified backup instead of dropping lot history.', 1;
                """);
            migrationBuilder.DropForeignKey(
                name: "FK_StockDocumentLines_StockLots_LotId",
                schema: "commerce",
                table: "StockDocumentLines");

            migrationBuilder.DropTable(
                name: "OrderLotAllocations",
                schema: "commerce");

            migrationBuilder.DropTable(
                name: "StockLotMovements",
                schema: "commerce");

            migrationBuilder.DropTable(
                name: "StockLots",
                schema: "commerce");

            migrationBuilder.DropIndex(
                name: "IX_StockDocumentLines_LotId",
                schema: "commerce",
                table: "StockDocumentLines");

            migrationBuilder.DropColumn(
                name: "ExpiresAt",
                schema: "commerce",
                table: "StockDocumentLines");

            migrationBuilder.DropColumn(
                name: "LotCode",
                schema: "commerce",
                table: "StockDocumentLines");

            migrationBuilder.DropColumn(
                name: "LotId",
                schema: "commerce",
                table: "StockDocumentLines");

            migrationBuilder.DropColumn(
                name: "TracksExpiry",
                schema: "commerce",
                table: "ProductVariants");
        }
    }
}
