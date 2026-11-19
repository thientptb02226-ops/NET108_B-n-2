using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Net108Khai.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class OrderStatusTimeline : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "DeliveredAt",
                schema: "commerce",
                table: "Orders",
                type: "datetimeoffset",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "OrderStatusEvents",
                schema: "commerce",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    OrderId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    FromStatus = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: true),
                    ToStatus = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    ActorUserId = table.Column<string>(type: "nvarchar(128)", nullable: true),
                    OccurredAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OrderStatusEvents", x => x.Id);
                    table.ForeignKey(
                        name: "FK_OrderStatusEvents_AspNetUsers_ActorUserId",
                        column: x => x.ActorUserId,
                        principalSchema: "commerce",
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_OrderStatusEvents_Orders_OrderId",
                        column: x => x.OrderId,
                        principalSchema: "commerce",
                        principalTable: "Orders",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_OrderStatusEvents_ActorUserId",
                schema: "commerce",
                table: "OrderStatusEvents",
                column: "ActorUserId");

            migrationBuilder.CreateIndex(
                name: "IX_OrderStatusEvents_OrderId_OccurredAt",
                schema: "commerce",
                table: "OrderStatusEvents",
                columns: new[] { "OrderId", "OccurredAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "OrderStatusEvents",
                schema: "commerce");

            migrationBuilder.DropColumn(
                name: "DeliveredAt",
                schema: "commerce",
                table: "Orders");
        }
    }
}
