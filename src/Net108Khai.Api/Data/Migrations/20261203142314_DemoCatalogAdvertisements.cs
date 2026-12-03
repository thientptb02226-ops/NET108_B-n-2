using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Net108Khai.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class DemoCatalogAdvertisements : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "DeletedAt",
                schema: "commerce",
                table: "Products",
                type: "datetimeoffset",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Advertisements",
                schema: "commerce",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Title = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    AdvertiserName = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    ContactInfo = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    Placement = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    ImageUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    TargetUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    StartsAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    EndsAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    FeeVnd = table.Column<long>(type: "bigint", nullable: false),
                    Enabled = table.Column<bool>(type: "bit", nullable: false),
                    Version = table.Column<int>(type: "int", nullable: false),
                    DeletedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Advertisements", x => x.Id);
                    table.CheckConstraint("CK_Advertisements_Placement", "[Placement] IN ('left','right')");
                    table.CheckConstraint("CK_Advertisements_Values", "[EndsAt]>[StartsAt] AND [FeeVnd]>=0 AND [Version]>0");
                });

            migrationBuilder.CreateIndex(
                name: "IX_Advertisements_Placement_StartsAt_EndsAt",
                schema: "commerce",
                table: "Advertisements",
                columns: new[] { "Placement", "StartsAt", "EndsAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                IF EXISTS(SELECT 1 FROM commerce.Advertisements) OR
                   EXISTS(SELECT 1 FROM commerce.Products WHERE DeletedAt IS NOT NULL)
                    THROW 51262,'Demo catalog or rental history exists; restore a verified backup instead of dropping it.',1;
                """);
            migrationBuilder.DropTable(
                name: "Advertisements",
                schema: "commerce");

            migrationBuilder.DropColumn(
                name: "DeletedAt",
                schema: "commerce",
                table: "Products");
        }
    }
}
