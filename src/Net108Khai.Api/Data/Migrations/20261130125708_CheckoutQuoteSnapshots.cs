using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Net108Khai.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class CheckoutQuoteSnapshots : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "CheckoutQuotes",
                schema: "commerce",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    UserId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    CartId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CartUpdatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    ExpiresAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    AddressSelectionKey = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    RecipientName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Phone = table.Column<string>(type: "nvarchar(16)", maxLength: 16, nullable: false),
                    AddressLine = table.Column<string>(type: "nvarchar(250)", maxLength: 250, nullable: false),
                    Ward = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    District = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    City = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    SubtotalVnd = table.Column<long>(type: "bigint", nullable: false),
                    ShippingVnd = table.Column<long>(type: "bigint", nullable: false),
                    TotalVnd = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CheckoutQuotes", x => x.Id);
                    table.CheckConstraint("CK_CheckoutQuotes_Amounts", "[SubtotalVnd] >= 0 AND [ShippingVnd] >= 0 AND [TotalVnd] = [SubtotalVnd] + [ShippingVnd]");
                    table.CheckConstraint("CK_CheckoutQuotes_Expiry", "[ExpiresAt] > [CreatedAt]");
                    table.ForeignKey(
                        name: "FK_CheckoutQuotes_AspNetUsers_UserId",
                        column: x => x.UserId,
                        principalSchema: "commerce",
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CheckoutQuotes_Carts_CartId",
                        column: x => x.CartId,
                        principalSchema: "commerce",
                        principalTable: "Carts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "CheckoutQuoteLines",
                schema: "commerce",
                columns: table => new
                {
                    QuoteId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    VariantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SellerId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Sku = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    ProductName = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    VariantName = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Quantity = table.Column<int>(type: "int", nullable: false),
                    UnitPriceVnd = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CheckoutQuoteLines", x => new { x.QuoteId, x.VariantId });
                    table.CheckConstraint("CK_CheckoutQuoteLines_Price", "[UnitPriceVnd] >= 0");
                    table.CheckConstraint("CK_CheckoutQuoteLines_Quantity", "[Quantity] > 0");
                    table.ForeignKey(
                        name: "FK_CheckoutQuoteLines_CheckoutQuotes_QuoteId",
                        column: x => x.QuoteId,
                        principalSchema: "commerce",
                        principalTable: "CheckoutQuotes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_CheckoutQuoteLines_ProductVariants_VariantId",
                        column: x => x.VariantId,
                        principalSchema: "commerce",
                        principalTable: "ProductVariants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CheckoutQuoteLines_Sellers_SellerId",
                        column: x => x.SellerId,
                        principalSchema: "commerce",
                        principalTable: "Sellers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "CheckoutQuoteParcels",
                schema: "commerce",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    QuoteId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SellerId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    WarehouseId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Quantity = table.Column<int>(type: "int", nullable: false),
                    ShippingVnd = table.Column<long>(type: "bigint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CheckoutQuoteParcels", x => x.Id);
                    table.CheckConstraint("CK_CheckoutQuoteParcels_Quantity", "[Quantity] > 0 AND [ShippingVnd] >= 0");
                    table.ForeignKey(
                        name: "FK_CheckoutQuoteParcels_CheckoutQuotes_QuoteId",
                        column: x => x.QuoteId,
                        principalSchema: "commerce",
                        principalTable: "CheckoutQuotes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_CheckoutQuoteParcels_Sellers_SellerId",
                        column: x => x.SellerId,
                        principalSchema: "commerce",
                        principalTable: "Sellers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CheckoutQuoteParcels_Warehouses_WarehouseId",
                        column: x => x.WarehouseId,
                        principalSchema: "commerce",
                        principalTable: "Warehouses",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CheckoutQuoteLines_SellerId",
                schema: "commerce",
                table: "CheckoutQuoteLines",
                column: "SellerId");

            migrationBuilder.CreateIndex(
                name: "IX_CheckoutQuoteLines_VariantId",
                schema: "commerce",
                table: "CheckoutQuoteLines",
                column: "VariantId");

            migrationBuilder.CreateIndex(
                name: "IX_CheckoutQuoteParcels_QuoteId_WarehouseId",
                schema: "commerce",
                table: "CheckoutQuoteParcels",
                columns: new[] { "QuoteId", "WarehouseId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_CheckoutQuoteParcels_SellerId",
                schema: "commerce",
                table: "CheckoutQuoteParcels",
                column: "SellerId");

            migrationBuilder.CreateIndex(
                name: "IX_CheckoutQuoteParcels_WarehouseId",
                schema: "commerce",
                table: "CheckoutQuoteParcels",
                column: "WarehouseId");

            migrationBuilder.CreateIndex(
                name: "IX_CheckoutQuotes_CartId",
                schema: "commerce",
                table: "CheckoutQuotes",
                column: "CartId");

            migrationBuilder.CreateIndex(
                name: "IX_CheckoutQuotes_UserId_ExpiresAt",
                schema: "commerce",
                table: "CheckoutQuotes",
                columns: new[] { "UserId", "ExpiresAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CheckoutQuoteLines",
                schema: "commerce");

            migrationBuilder.DropTable(
                name: "CheckoutQuoteParcels",
                schema: "commerce");

            migrationBuilder.DropTable(
                name: "CheckoutQuotes",
                schema: "commerce");
        }
    }
}
