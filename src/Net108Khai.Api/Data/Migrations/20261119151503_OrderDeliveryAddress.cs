using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Net108Khai.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class OrderDeliveryAddress : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "AddressSelectionKey",
                schema: "commerce",
                table: "Orders",
                type: "nvarchar(80)",
                maxLength: 80,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DeliveryAddressLine",
                schema: "commerce",
                table: "Orders",
                type: "nvarchar(250)",
                maxLength: 250,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DeliveryCity",
                schema: "commerce",
                table: "Orders",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DeliveryDistrict",
                schema: "commerce",
                table: "Orders",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DeliveryPhone",
                schema: "commerce",
                table: "Orders",
                type: "nvarchar(16)",
                maxLength: 16,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DeliveryRecipientName",
                schema: "commerce",
                table: "Orders",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DeliveryWard",
                schema: "commerce",
                table: "Orders",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AddressSelectionKey",
                schema: "commerce",
                table: "Orders");

            migrationBuilder.DropColumn(
                name: "DeliveryAddressLine",
                schema: "commerce",
                table: "Orders");

            migrationBuilder.DropColumn(
                name: "DeliveryCity",
                schema: "commerce",
                table: "Orders");

            migrationBuilder.DropColumn(
                name: "DeliveryDistrict",
                schema: "commerce",
                table: "Orders");

            migrationBuilder.DropColumn(
                name: "DeliveryPhone",
                schema: "commerce",
                table: "Orders");

            migrationBuilder.DropColumn(
                name: "DeliveryRecipientName",
                schema: "commerce",
                table: "Orders");

            migrationBuilder.DropColumn(
                name: "DeliveryWard",
                schema: "commerce",
                table: "Orders");
        }
    }
}
