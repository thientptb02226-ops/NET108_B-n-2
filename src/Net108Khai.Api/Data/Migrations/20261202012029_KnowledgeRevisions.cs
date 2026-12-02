using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Net108Khai.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class KnowledgeRevisions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "KnowledgeRevisions",
                schema: "commerce",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    DocumentId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Version = table.Column<int>(type: "int", nullable: false),
                    Action = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    SnapshotJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    ActorUserId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: true),
                    RecordedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_KnowledgeRevisions", x => x.Id);
                    table.CheckConstraint("CK_KnowledgeRevisions_Json", "ISJSON([SnapshotJson]) = 1");
                    table.ForeignKey(
                        name: "FK_KnowledgeRevisions_AspNetUsers_ActorUserId",
                        column: x => x.ActorUserId,
                        principalSchema: "commerce",
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_KnowledgeRevisions_KnowledgeDocuments_DocumentId",
                        column: x => x.DocumentId,
                        principalSchema: "commerce",
                        principalTable: "KnowledgeDocuments",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_KnowledgeRevisions_ActorUserId",
                schema: "commerce",
                table: "KnowledgeRevisions",
                column: "ActorUserId");

            migrationBuilder.CreateIndex(
                name: "IX_KnowledgeRevisions_DocumentId_RecordedAt_Id",
                schema: "commerce",
                table: "KnowledgeRevisions",
                columns: new[] { "DocumentId", "RecordedAt", "Id" });
            migrationBuilder.Sql("""
                INSERT INTO [commerce].[KnowledgeRevisions]
                    ([Id], [DocumentId], [Version], [Action], [SnapshotJson], [ActorUserId], [RecordedAt])
                SELECT NEWID(), d.[Id], d.[Version], 'baseline',
                    (SELECT d.[Id] AS id, d.[Title] AS title, d.[Content] AS content,
                        d.[SourceUrl] AS sourceUrl, d.[Locale] AS locale, d.[Audience] AS audience,
                        d.[Status] AS status, d.[Version] AS version, d.[EffectiveFrom] AS effectiveFrom,
                        d.[EffectiveUntil] AS effectiveUntil, d.[ApprovedByUserId] AS approvedByUserId,
                        d.[ApprovedAt] AS approvedAt, d.[UpdatedAt] AS updatedAt
                     FOR JSON PATH, INCLUDE_NULL_VALUES, WITHOUT_ARRAY_WRAPPER),
                    NULL, SYSDATETIMEOFFSET()
                FROM [commerce].[KnowledgeDocuments] d;
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                IF EXISTS (SELECT 1 FROM [commerce].[KnowledgeRevisions])
                    THROW 51071, 'Knowledge history contains data. Restore a verified backup instead of dropping history.', 1;
                """);
            migrationBuilder.DropTable(
                name: "KnowledgeRevisions",
                schema: "commerce");
        }
    }
}
