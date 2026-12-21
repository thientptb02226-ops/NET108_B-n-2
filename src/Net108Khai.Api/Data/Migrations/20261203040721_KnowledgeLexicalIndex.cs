using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Net108Khai.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class KnowledgeLexicalIndex : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddUniqueConstraint(
                name: "AK_KnowledgeRevisions_Id_DocumentId_Version",
                schema: "commerce",
                table: "KnowledgeRevisions",
                columns: new[] { "Id", "DocumentId", "Version" });

            migrationBuilder.CreateTable(
                name: "KnowledgeChunks",
                schema: "commerce",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    DocumentId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    RevisionId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Version = table.Column<int>(type: "int", nullable: false),
                    Ordinal = table.Column<int>(type: "int", nullable: false),
                    StartOffset = table.Column<int>(type: "int", nullable: false),
                    Text = table.Column<string>(type: "nvarchar(max)", maxLength: 20000, nullable: false),
                    TextHash = table.Column<string>(type: "nchar(64)", fixedLength: true, maxLength: 64, nullable: false),
                    PipelineVersion = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    IndexedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_KnowledgeChunks", x => x.Id);
                    table.CheckConstraint("CK_KnowledgeChunks_Position", "[Ordinal]>0 AND [StartOffset]>=0 AND DATALENGTH([Text])>0");
                    table.ForeignKey(
                        name: "FK_KnowledgeChunks_KnowledgeDocuments_DocumentId",
                        column: x => x.DocumentId,
                        principalSchema: "commerce",
                        principalTable: "KnowledgeDocuments",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_KnowledgeChunks_KnowledgeRevisions_RevisionId_DocumentId_Version",
                        columns: x => new { x.RevisionId, x.DocumentId, x.Version },
                        principalSchema: "commerce",
                        principalTable: "KnowledgeRevisions",
                        principalColumns: new[] { "Id", "DocumentId", "Version" },
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "KnowledgeChunkTerms",
                schema: "commerce",
                columns: table => new
                {
                    ChunkId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Term = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false, collation: "Latin1_General_100_BIN2")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_KnowledgeChunkTerms", x => new { x.ChunkId, x.Term });
                    table.ForeignKey(
                        name: "FK_KnowledgeChunkTerms_KnowledgeChunks_ChunkId",
                        column: x => x.ChunkId,
                        principalSchema: "commerce",
                        principalTable: "KnowledgeChunks",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_KnowledgeChunks_DocumentId_Version_Ordinal",
                schema: "commerce",
                table: "KnowledgeChunks",
                columns: new[] { "DocumentId", "Version", "Ordinal" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_KnowledgeChunks_RevisionId_DocumentId_Version",
                schema: "commerce",
                table: "KnowledgeChunks",
                columns: new[] { "RevisionId", "DocumentId", "Version" });

            migrationBuilder.CreateIndex(
                name: "IX_KnowledgeChunkTerms_Term_ChunkId",
                schema: "commerce",
                table: "KnowledgeChunkTerms",
                columns: new[] { "Term", "ChunkId" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                IF EXISTS(SELECT 1 FROM commerce.KnowledgeChunks)
                    THROW 51250,'Knowledge index contains data; use a verified backup or planned reindex cutover.',1;
                """);
            migrationBuilder.DropTable(
                name: "KnowledgeChunkTerms",
                schema: "commerce");

            migrationBuilder.DropTable(
                name: "KnowledgeChunks",
                schema: "commerce");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_KnowledgeRevisions_Id_DocumentId_Version",
                schema: "commerce",
                table: "KnowledgeRevisions");
        }
    }
}
