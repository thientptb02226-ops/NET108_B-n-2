using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Net108Khai.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class ReadingSamples : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ReadingSamples",
                schema: "commerce",
                columns: table => new
                {
                    ProductId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Slug = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Title = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Author = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Source = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    RightsBasis = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    ApprovedByUserId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    ApprovedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: true),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ReadingSamples", x => x.ProductId);
                    table.ForeignKey(
                        name: "FK_ReadingSamples_AspNetUsers_ApprovedByUserId",
                        column: x => x.ApprovedByUserId,
                        principalSchema: "commerce",
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ReadingSamples_Products_ProductId",
                        column: x => x.ProductId,
                        principalSchema: "commerce",
                        principalTable: "Products",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ReadingChapters",
                schema: "commerce",
                columns: table => new
                {
                    ProductId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Number = table.Column<int>(type: "int", nullable: false),
                    Title = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Content = table.Column<string>(type: "nvarchar(max)", maxLength: 20000, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ReadingChapters", x => new { x.ProductId, x.Number });
                    table.CheckConstraint("CK_ReadingChapters_Number", "[Number] > 0");
                    table.ForeignKey(
                        name: "FK_ReadingChapters_ReadingSamples_ProductId",
                        column: x => x.ProductId,
                        principalSchema: "commerce",
                        principalTable: "ReadingSamples",
                        principalColumn: "ProductId",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ReadingSamples_ApprovedByUserId",
                schema: "commerce",
                table: "ReadingSamples",
                column: "ApprovedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_ReadingSamples_Slug",
                schema: "commerce",
                table: "ReadingSamples",
                column: "Slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ReadingSamples_Status_UpdatedAt",
                schema: "commerce",
                table: "ReadingSamples",
                columns: new[] { "Status", "UpdatedAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ReadingChapters",
                schema: "commerce");

            migrationBuilder.DropTable(
                name: "ReadingSamples",
                schema: "commerce");
        }
    }
}
