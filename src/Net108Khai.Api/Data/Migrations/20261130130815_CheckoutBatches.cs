using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Net108Khai.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class CheckoutBatches : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "CheckoutBatchId",
                schema: "commerce",
                table: "Orders",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "SellerId",
                schema: "commerce",
                table: "Orders",
                type: "uniqueidentifier",
                nullable: true);

            // Older orders can contain multiple sellers. Backfill only unambiguous orders.
            const string backfill = """
                UPDATE o SET SellerId = s.SellerId
                FROM [commerce].[Orders] o
                JOIN (
                    SELECT oi.OrderId, CONVERT(uniqueidentifier, MIN(CONVERT(nvarchar(36), p.SellerId))) AS SellerId
                    FROM [commerce].[OrderItems] oi
                    JOIN [commerce].[ProductVariants] v ON v.Id = oi.VariantId
                    JOIN [commerce].[Products] p ON p.Id = v.ProductId
                    GROUP BY oi.OrderId
                    HAVING COUNT(DISTINCT p.SellerId) = 1
                ) s ON s.OrderId = o.Id;
                """;
            migrationBuilder.Sql("EXEC(N'" + backfill.Replace("'", "''") + "');");

            migrationBuilder.CreateTable(
                name: "CheckoutBatches",
                schema: "commerce",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    UserId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    QuoteId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    IdempotencyKey = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    PaymentMethod = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    TotalVnd = table.Column<long>(type: "bigint", nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CheckoutBatches", x => x.Id);
                    table.CheckConstraint("CK_CheckoutBatches_Total", "[TotalVnd] >= 0");
                    table.ForeignKey(
                        name: "FK_CheckoutBatches_AspNetUsers_UserId",
                        column: x => x.UserId,
                        principalSchema: "commerce",
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CheckoutBatches_CheckoutQuotes_QuoteId",
                        column: x => x.QuoteId,
                        principalSchema: "commerce",
                        principalTable: "CheckoutQuotes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Orders_CheckoutBatchId",
                schema: "commerce",
                table: "Orders",
                column: "CheckoutBatchId");

            migrationBuilder.CreateIndex(
                name: "IX_Orders_SellerId",
                schema: "commerce",
                table: "Orders",
                column: "SellerId");

            migrationBuilder.CreateIndex(
                name: "IX_CheckoutBatches_QuoteId",
                schema: "commerce",
                table: "CheckoutBatches",
                column: "QuoteId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_CheckoutBatches_UserId_IdempotencyKey",
                schema: "commerce",
                table: "CheckoutBatches",
                columns: new[] { "UserId", "IdempotencyKey" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Orders_CheckoutBatches_CheckoutBatchId",
                schema: "commerce",
                table: "Orders",
                column: "CheckoutBatchId",
                principalSchema: "commerce",
                principalTable: "CheckoutBatches",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Orders_Sellers_SellerId",
                schema: "commerce",
                table: "Orders",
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
                name: "FK_Orders_CheckoutBatches_CheckoutBatchId",
                schema: "commerce",
                table: "Orders");

            migrationBuilder.DropForeignKey(
                name: "FK_Orders_Sellers_SellerId",
                schema: "commerce",
                table: "Orders");

            migrationBuilder.DropTable(
                name: "CheckoutBatches",
                schema: "commerce");

            migrationBuilder.DropIndex(
                name: "IX_Orders_CheckoutBatchId",
                schema: "commerce",
                table: "Orders");

            migrationBuilder.DropIndex(
                name: "IX_Orders_SellerId",
                schema: "commerce",
                table: "Orders");

            migrationBuilder.DropColumn(
                name: "CheckoutBatchId",
                schema: "commerce",
                table: "Orders");

            migrationBuilder.DropColumn(
                name: "SellerId",
                schema: "commerce",
                table: "Orders");
        }
    }
}
