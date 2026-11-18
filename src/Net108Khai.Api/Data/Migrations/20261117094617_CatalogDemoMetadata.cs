using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Net108Khai.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class CatalogDemoMetadata : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Category",
                schema: "commerce",
                table: "Products",
                type: "nvarchar(30)",
                maxLength: 30,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ImageUrl",
                schema: "commerce",
                table: "Products",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsDemo",
                schema: "commerce",
                table: "Products",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "SellerName",
                schema: "commerce",
                table: "Products",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "WarehouseName",
                schema: "commerce",
                table: "Products",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Category",
                schema: "commerce",
                table: "Products");

            migrationBuilder.DropColumn(
                name: "ImageUrl",
                schema: "commerce",
                table: "Products");

            migrationBuilder.DropColumn(
                name: "IsDemo",
                schema: "commerce",
                table: "Products");

            migrationBuilder.DropColumn(
                name: "SellerName",
                schema: "commerce",
                table: "Products");

            migrationBuilder.DropColumn(
                name: "WarehouseName",
                schema: "commerce",
                table: "Products");
        }
    }
}
