using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Net108Khai.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class EmailCodeChallenges : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "EmailCodeChallenges",
                schema: "commerce",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    UserId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    Purpose = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    CodeHash = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    ProtectedSecret = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: false),
                    ProtectedToken = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: false),
                    Attempts = table.Column<int>(type: "int", nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    ExpiresAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    ConsumedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EmailCodeChallenges", x => x.Id);
                    table.CheckConstraint("CK_EmailCodeChallenges_Attempts", "[Attempts] BETWEEN 0 AND 5");
                    table.ForeignKey(
                        name: "FK_EmailCodeChallenges_AspNetUsers_UserId",
                        column: x => x.UserId,
                        principalSchema: "commerce",
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_EmailCodeChallenges_ExpiresAt",
                schema: "commerce",
                table: "EmailCodeChallenges",
                column: "ExpiresAt");

            migrationBuilder.CreateIndex(
                name: "IX_EmailCodeChallenges_UserId_Purpose",
                schema: "commerce",
                table: "EmailCodeChallenges",
                columns: new[] { "UserId", "Purpose" },
                unique: true,
                filter: "[ConsumedAt] IS NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                IF EXISTS (SELECT 1 FROM [commerce].[EmailCodeChallenges])
                    THROW 51092, 'Email challenges contain data. Restore a verified backup instead of dropping challenges.', 1;
                """);
            migrationBuilder.DropTable(
                name: "EmailCodeChallenges",
                schema: "commerce");
        }
    }
}
