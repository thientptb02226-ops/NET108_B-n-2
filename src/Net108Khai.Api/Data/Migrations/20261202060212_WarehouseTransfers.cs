using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Net108Khai.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class WarehouseTransfers : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "WarehouseTransferId",
                schema: "commerce",
                table: "WarehouseMovements",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "WarehouseTransfers",
                schema: "commerce",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    VariantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    FromWarehouseId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    ToWarehouseId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Quantity = table.Column<int>(type: "int", nullable: false),
                    GlobalStock = table.Column<int>(type: "int", nullable: false),
                    Reason = table.Column<string>(type: "nvarchar(190)", maxLength: 190, nullable: false),
                    ActorUserId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WarehouseTransfers", x => x.Id);
                    table.CheckConstraint("CK_WarehouseTransfers_GlobalStock", "[GlobalStock] >= 0");
                    table.CheckConstraint("CK_WarehouseTransfers_Quantity", "[Quantity] BETWEEN 1 AND 100000");
                    table.CheckConstraint("CK_WarehouseTransfers_Warehouses", "[FromWarehouseId] <> [ToWarehouseId]");
                    table.ForeignKey(
                        name: "FK_WarehouseTransfers_ProductVariants_VariantId",
                        column: x => x.VariantId,
                        principalSchema: "commerce",
                        principalTable: "ProductVariants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_WarehouseTransfers_Warehouses_FromWarehouseId",
                        column: x => x.FromWarehouseId,
                        principalSchema: "commerce",
                        principalTable: "Warehouses",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_WarehouseTransfers_Warehouses_ToWarehouseId",
                        column: x => x.ToWarehouseId,
                        principalSchema: "commerce",
                        principalTable: "Warehouses",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_WarehouseMovements_WarehouseTransferId_WarehouseId",
                schema: "commerce",
                table: "WarehouseMovements",
                columns: new[] { "WarehouseTransferId", "WarehouseId" },
                unique: true,
                filter: "[WarehouseTransferId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_WarehouseTransfers_FromWarehouseId_CreatedAt",
                schema: "commerce",
                table: "WarehouseTransfers",
                columns: new[] { "FromWarehouseId", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_WarehouseTransfers_ToWarehouseId_CreatedAt",
                schema: "commerce",
                table: "WarehouseTransfers",
                columns: new[] { "ToWarehouseId", "CreatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_WarehouseTransfers_VariantId",
                schema: "commerce",
                table: "WarehouseTransfers",
                column: "VariantId");

            migrationBuilder.AddForeignKey(
                name: "FK_WarehouseMovements_WarehouseTransfers_WarehouseTransferId",
                schema: "commerce",
                table: "WarehouseMovements",
                column: "WarehouseTransferId",
                principalSchema: "commerce",
                principalTable: "WarehouseTransfers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                IF EXISTS (SELECT 1 FROM [commerce].[WarehouseTransfers])
                    THROW 51091, 'Warehouse transfers contain data. Restore a verified backup instead of dropping transfer history.', 1;
                """);
            migrationBuilder.DropForeignKey(
                name: "FK_WarehouseMovements_WarehouseTransfers_WarehouseTransferId",
                schema: "commerce",
                table: "WarehouseMovements");

            migrationBuilder.DropTable(
                name: "WarehouseTransfers",
                schema: "commerce");

            migrationBuilder.DropIndex(
                name: "IX_WarehouseMovements_WarehouseTransferId_WarehouseId",
                schema: "commerce",
                table: "WarehouseMovements");

            migrationBuilder.DropColumn(
                name: "WarehouseTransferId",
                schema: "commerce",
                table: "WarehouseMovements");
        }
    }
}
