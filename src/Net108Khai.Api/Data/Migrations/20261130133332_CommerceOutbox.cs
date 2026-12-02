using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Net108Khai.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class CommerceOutbox : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "CommerceOutboxEvents",
                schema: "commerce",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Type = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    AggregateId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    PayloadJson = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: false),
                    OccurredAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    DispatchedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: true),
                    Attempts = table.Column<int>(type: "int", nullable: false),
                    LastError = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CommerceOutboxEvents", x => x.Id);
                    table.CheckConstraint("CK_CommerceOutboxEvents_Attempts", "[Attempts] >= 0");
                });

            migrationBuilder.CreateIndex(
                name: "IX_CommerceOutboxEvents_AggregateId_Type",
                schema: "commerce",
                table: "CommerceOutboxEvents",
                columns: new[] { "AggregateId", "Type" });

            migrationBuilder.CreateIndex(
                name: "IX_CommerceOutboxEvents_DispatchedAt_OccurredAt",
                schema: "commerce",
                table: "CommerceOutboxEvents",
                columns: new[] { "DispatchedAt", "OccurredAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                IF EXISTS (SELECT 1 FROM [commerce].[CommerceOutboxEvents])
                    THROW 51021, 'Outbox events exist; export them before rolling back CommerceOutbox.', 1;
                """);
            migrationBuilder.DropTable(
                name: "CommerceOutboxEvents",
                schema: "commerce");
        }
    }
}
