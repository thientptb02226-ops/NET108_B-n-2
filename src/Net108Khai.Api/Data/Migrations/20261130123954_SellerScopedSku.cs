using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Net108Khai.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class SellerScopedSku : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("IF EXISTS (SELECT 1 FROM [commerce].[Products] WHERE [SellerId] IS NULL) THROW 51001, 'Assign a seller to every existing product before migrating SKU scope.', 1;");

            migrationBuilder.DropIndex(
                name: "IX_ProductVariants_Sku",
                schema: "commerce",
                table: "ProductVariants");

            migrationBuilder.AddColumn<Guid>(
                name: "SellerId",
                schema: "commerce",
                table: "ProductVariants",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.Sql("EXEC(N'UPDATE v SET [SellerId] = p.[SellerId] FROM [commerce].[ProductVariants] v JOIN [commerce].[Products] p ON p.[Id] = v.[ProductId];');");

            migrationBuilder.AlterColumn<Guid>(
                name: "SellerId",
                schema: "commerce",
                table: "ProductVariants",
                type: "uniqueidentifier",
                nullable: false,
                oldClrType: typeof(Guid),
                oldType: "uniqueidentifier",
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_ProductVariants_SellerId_Sku",
                schema: "commerce",
                table: "ProductVariants",
                columns: new[] { "SellerId", "Sku" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_ProductVariants_Sellers_SellerId",
                schema: "commerce",
                table: "ProductVariants",
                column: "SellerId",
                principalSchema: "commerce",
                principalTable: "Sellers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("IF EXISTS (SELECT 1 FROM [commerce].[ProductVariants] GROUP BY [Sku] HAVING COUNT(*) > 1) THROW 51002, 'Cannot restore global SKU uniqueness while sellers share a SKU.', 1;");

            migrationBuilder.DropForeignKey(
                name: "FK_ProductVariants_Sellers_SellerId",
                schema: "commerce",
                table: "ProductVariants");

            migrationBuilder.DropIndex(
                name: "IX_ProductVariants_SellerId_Sku",
                schema: "commerce",
                table: "ProductVariants");

            migrationBuilder.DropColumn(
                name: "SellerId",
                schema: "commerce",
                table: "ProductVariants");

            migrationBuilder.CreateIndex(
                name: "IX_ProductVariants_Sku",
                schema: "commerce",
                table: "ProductVariants",
                column: "Sku",
                unique: true);
        }
    }
}
