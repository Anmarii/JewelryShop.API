using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace JewelryShop.API.Migrations
{
    /// <inheritdoc />
    public partial class AddUniqueIndexOnProductSlug : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "IX_Products_Slug",
                table: "Products",
                column: "Slug",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Products_Slug",
                table: "Products");
        }
    }
}
