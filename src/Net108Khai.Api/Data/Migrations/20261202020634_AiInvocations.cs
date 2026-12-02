using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Net108Khai.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AiInvocations : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AiInvocations",
                schema: "commerce",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    TraceId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    PromptVersion = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    Model = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    StartedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    CompletedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: true),
                    DurationMs = table.Column<long>(type: "bigint", nullable: true),
                    StatusCode = table.Column<int>(type: "int", nullable: true),
                    ErrorCode = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: true),
                    UsageStatus = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    InputTokens = table.Column<int>(type: "int", nullable: true),
                    OutputTokens = table.Column<int>(type: "int", nullable: true),
                    TotalTokens = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AiInvocations", x => x.Id);
                    table.CheckConstraint("CK_AiInvocations_Duration", "[DurationMs] IS NULL OR [DurationMs]>=0");
                    table.CheckConstraint("CK_AiInvocations_Tokens", "([InputTokens] IS NULL OR [InputTokens]>=0) AND ([OutputTokens] IS NULL OR [OutputTokens]>=0) AND ([TotalTokens] IS NULL OR [TotalTokens]>=0)");
                });

            migrationBuilder.CreateIndex(
                name: "IX_AiInvocations_StartedAt_Id",
                schema: "commerce",
                table: "AiInvocations",
                columns: new[] { "StartedAt", "Id" });

            migrationBuilder.CreateIndex(
                name: "IX_AiInvocations_TraceId",
                schema: "commerce",
                table: "AiInvocations",
                column: "TraceId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                IF EXISTS (SELECT 1 FROM [commerce].[AiInvocations])
                    THROW 51094, 'AI invocations contain data. Restore a verified backup instead of dropping call history.', 1;
                """);
            migrationBuilder.DropTable(
                name: "AiInvocations",
                schema: "commerce");
        }
    }
}
