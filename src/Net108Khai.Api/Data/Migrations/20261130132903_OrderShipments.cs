using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Net108Khai.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class OrderShipments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Shipments",
                schema: "commerce",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    OrderId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    WarehouseId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    DeliveredAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Shipments", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Shipments_Orders_OrderId",
                        column: x => x.OrderId,
                        principalSchema: "commerce",
                        principalTable: "Orders",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Shipments_Warehouses_WarehouseId",
                        column: x => x.WarehouseId,
                        principalSchema: "commerce",
                        principalTable: "Warehouses",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ShipmentLines",
                schema: "commerce",
                columns: table => new
                {
                    ShipmentId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    VariantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Quantity = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ShipmentLines", x => new { x.ShipmentId, x.VariantId });
                    table.CheckConstraint("CK_ShipmentLines_Quantity", "[Quantity] > 0");
                    table.ForeignKey(
                        name: "FK_ShipmentLines_ProductVariants_VariantId",
                        column: x => x.VariantId,
                        principalSchema: "commerce",
                        principalTable: "ProductVariants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ShipmentLines_Shipments_ShipmentId",
                        column: x => x.ShipmentId,
                        principalSchema: "commerce",
                        principalTable: "Shipments",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ShipmentLines_VariantId",
                schema: "commerce",
                table: "ShipmentLines",
                column: "VariantId");

            migrationBuilder.CreateIndex(
                name: "IX_Shipments_OrderId_WarehouseId",
                schema: "commerce",
                table: "Shipments",
                columns: new[] { "OrderId", "WarehouseId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Shipments_Status_UpdatedAt",
                schema: "commerce",
                table: "Shipments",
                columns: new[] { "Status", "UpdatedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_Shipments_WarehouseId",
                schema: "commerce",
                table: "Shipments",
                column: "WarehouseId");

            migrationBuilder.Sql("""
                INSERT INTO [commerce].[Shipments] (Id, OrderId, WarehouseId, Status, UpdatedAt, DeliveredAt)
                SELECT NEWID(), a.OrderId, a.WarehouseId, o.Status, o.CreatedAt, o.DeliveredAt
                FROM [commerce].[OrderStockAllocations] a
                JOIN [commerce].[Orders] o ON o.Id = a.OrderId
                GROUP BY a.OrderId, a.WarehouseId, o.Status, o.CreatedAt, o.DeliveredAt;

                INSERT INTO [commerce].[ShipmentLines] (ShipmentId, VariantId, Quantity)
                SELECT s.Id, a.VariantId, a.Quantity
                FROM [commerce].[OrderStockAllocations] a
                JOIN [commerce].[Shipments] s ON s.OrderId = a.OrderId AND s.WarehouseId = a.WarehouseId;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                IF EXISTS (SELECT 1 FROM [commerce].[Shipments])
                    THROW 51020, 'Shipment data exists; export it before rolling back OrderShipments.', 1;
                """);
            migrationBuilder.DropTable(
                name: "ShipmentLines",
                schema: "commerce");

            migrationBuilder.DropTable(
                name: "Shipments",
                schema: "commerce");
        }
    }
}
