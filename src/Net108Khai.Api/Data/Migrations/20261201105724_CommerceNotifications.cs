using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Net108Khai.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class CommerceNotifications : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "DeadLetteredAt",
                schema: "commerce",
                table: "CommerceOutboxEvents",
                type: "datetimeoffset",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "NextAttemptAt",
                schema: "commerce",
                table: "CommerceOutboxEvents",
                type: "datetimeoffset",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "CommerceNotifications",
                schema: "commerce",
                columns: table => new
                {
                    EventId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    UserId = table.Column<string>(type: "nvarchar(128)", maxLength: 128, nullable: false),
                    OrderId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Type = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    OccurredAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    ReadAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CommerceNotifications", x => x.EventId);
                    table.ForeignKey(
                        name: "FK_CommerceNotifications_AspNetUsers_UserId",
                        column: x => x.UserId,
                        principalSchema: "commerce",
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CommerceNotifications_CommerceOutboxEvents_EventId",
                        column: x => x.EventId,
                        principalSchema: "commerce",
                        principalTable: "CommerceOutboxEvents",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CommerceNotifications_Orders_OrderId",
                        column: x => x.OrderId,
                        principalSchema: "commerce",
                        principalTable: "Orders",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CommerceOutboxEvents_DispatchedAt_DeadLetteredAt_NextAttemptAt_OccurredAt",
                schema: "commerce",
                table: "CommerceOutboxEvents",
                columns: new[] { "DispatchedAt", "DeadLetteredAt", "NextAttemptAt", "OccurredAt" });

            migrationBuilder.CreateIndex(
                name: "IX_CommerceNotifications_OrderId",
                schema: "commerce",
                table: "CommerceNotifications",
                column: "OrderId");

            migrationBuilder.CreateIndex(
                name: "IX_CommerceNotifications_UserId_OccurredAt",
                schema: "commerce",
                table: "CommerceNotifications",
                columns: new[] { "UserId", "OccurredAt" });

            migrationBuilder.CreateIndex(
                name: "IX_CommerceNotifications_UserId_ReadAt",
                schema: "commerce",
                table: "CommerceNotifications",
                columns: new[] { "UserId", "ReadAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CommerceNotifications",
                schema: "commerce");

            migrationBuilder.DropIndex(
                name: "IX_CommerceOutboxEvents_DispatchedAt_DeadLetteredAt_NextAttemptAt_OccurredAt",
                schema: "commerce",
                table: "CommerceOutboxEvents");

            migrationBuilder.DropColumn(
                name: "DeadLetteredAt",
                schema: "commerce",
                table: "CommerceOutboxEvents");

            migrationBuilder.DropColumn(
                name: "NextAttemptAt",
                schema: "commerce",
                table: "CommerceOutboxEvents");
        }
    }
}
