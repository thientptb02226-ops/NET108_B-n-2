using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Net108Khai.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class StockDocuments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "StockDocumentId",
                schema: "commerce",
                table: "WarehouseMovements",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "StockDocumentId",
                schema: "commerce",
                table: "InventoryMovements",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "StockDocuments",
                schema: "commerce",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    WarehouseId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SupplierId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    Type = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Reason = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    CreatedByUserId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    PostedByUserId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    PostedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: true),
                    CancelledAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StockDocuments", x => x.Id);
                    table.CheckConstraint("CK_StockDocuments_Status", "[Status] IN ('draft','posted','cancelled')");
                    table.CheckConstraint("CK_StockDocuments_Type", "[Type] IN ('receipt','issue')");
                    table.ForeignKey(
                        name: "FK_StockDocuments_AspNetUsers_CreatedByUserId",
                        column: x => x.CreatedByUserId,
                        principalSchema: "commerce",
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_StockDocuments_AspNetUsers_PostedByUserId",
                        column: x => x.PostedByUserId,
                        principalSchema: "commerce",
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_StockDocuments_WarehouseSuppliers_SupplierId",
                        column: x => x.SupplierId,
                        principalSchema: "commerce",
                        principalTable: "WarehouseSuppliers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_StockDocuments_Warehouses_WarehouseId",
                        column: x => x.WarehouseId,
                        principalSchema: "commerce",
                        principalTable: "Warehouses",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "StockDocumentLines",
                schema: "commerce",
                columns: table => new
                {
                    DocumentId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    VariantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Sku = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    Quantity = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StockDocumentLines", x => new { x.DocumentId, x.VariantId });
                    table.CheckConstraint("CK_StockDocumentLines_Quantity", "[Quantity] BETWEEN 1 AND 100000");
                    table.ForeignKey(
                        name: "FK_StockDocumentLines_ProductVariants_VariantId",
                        column: x => x.VariantId,
                        principalSchema: "commerce",
                        principalTable: "ProductVariants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_StockDocumentLines_StockDocuments_DocumentId",
                        column: x => x.DocumentId,
                        principalSchema: "commerce",
                        principalTable: "StockDocuments",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_WarehouseMovements_StockDocumentId",
                schema: "commerce",
                table: "WarehouseMovements",
                column: "StockDocumentId");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryMovements_StockDocumentId",
                schema: "commerce",
                table: "InventoryMovements",
                column: "StockDocumentId");

            migrationBuilder.CreateIndex(
                name: "IX_StockDocumentLines_VariantId",
                schema: "commerce",
                table: "StockDocumentLines",
                column: "VariantId");

            migrationBuilder.CreateIndex(
                name: "IX_StockDocuments_CreatedByUserId",
                schema: "commerce",
                table: "StockDocuments",
                column: "CreatedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_StockDocuments_PostedByUserId",
                schema: "commerce",
                table: "StockDocuments",
                column: "PostedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_StockDocuments_SupplierId",
                schema: "commerce",
                table: "StockDocuments",
                column: "SupplierId");

            migrationBuilder.CreateIndex(
                name: "IX_StockDocuments_WarehouseId_CreatedAt_Id",
                schema: "commerce",
                table: "StockDocuments",
                columns: new[] { "WarehouseId", "CreatedAt", "Id" });

            migrationBuilder.AddForeignKey(
                name: "FK_InventoryMovements_StockDocuments_StockDocumentId",
                schema: "commerce",
                table: "InventoryMovements",
                column: "StockDocumentId",
                principalSchema: "commerce",
                principalTable: "StockDocuments",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_WarehouseMovements_StockDocuments_StockDocumentId",
                schema: "commerce",
                table: "WarehouseMovements",
                column: "StockDocumentId",
                principalSchema: "commerce",
                principalTable: "StockDocuments",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                IF EXISTS (SELECT 1 FROM [commerce].[StockDocuments])
                    THROW 51073, 'Stock documents contain data. Restore a verified backup instead of dropping documents.', 1;
                """);
            migrationBuilder.DropForeignKey(
                name: "FK_InventoryMovements_StockDocuments_StockDocumentId",
                schema: "commerce",
                table: "InventoryMovements");

            migrationBuilder.DropForeignKey(
                name: "FK_WarehouseMovements_StockDocuments_StockDocumentId",
                schema: "commerce",
                table: "WarehouseMovements");

            migrationBuilder.DropTable(
                name: "StockDocumentLines",
                schema: "commerce");

            migrationBuilder.DropTable(
                name: "StockDocuments",
                schema: "commerce");

            migrationBuilder.DropIndex(
                name: "IX_WarehouseMovements_StockDocumentId",
                schema: "commerce",
                table: "WarehouseMovements");

            migrationBuilder.DropIndex(
                name: "IX_InventoryMovements_StockDocumentId",
                schema: "commerce",
                table: "InventoryMovements");

            migrationBuilder.DropColumn(
                name: "StockDocumentId",
                schema: "commerce",
                table: "WarehouseMovements");

            migrationBuilder.DropColumn(
                name: "StockDocumentId",
                schema: "commerce",
                table: "InventoryMovements");
        }
    }
}
