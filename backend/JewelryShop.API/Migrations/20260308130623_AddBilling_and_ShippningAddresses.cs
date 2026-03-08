using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace JewelryShop.API.Migrations
{
    /// <inheritdoc />
    public partial class AddBilling_and_ShippningAddresses : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DefaultAddressCity",
                table: "Users",
                type: "character varying(128)",
                maxLength: 128,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DefaultAddressCompany",
                table: "Users",
                type: "character varying(128)",
                maxLength: 128,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DefaultAddressCountry",
                table: "Users",
                type: "character varying(128)",
                maxLength: 128,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DefaultAddressFullName",
                table: "Users",
                type: "character varying(128)",
                maxLength: 128,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DefaultAddressLine1",
                table: "Users",
                type: "character varying(128)",
                maxLength: 128,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DefaultAddressLine2",
                table: "Users",
                type: "character varying(128)",
                maxLength: 128,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DefaultAddressPhone",
                table: "Users",
                type: "character varying(32)",
                maxLength: 32,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DefaultAddressPostalCode",
                table: "Users",
                type: "character varying(64)",
                maxLength: 64,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DefaultAddressRegion",
                table: "Users",
                type: "character varying(128)",
                maxLength: 128,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DefaultAddressCity",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "DefaultAddressCompany",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "DefaultAddressCountry",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "DefaultAddressFullName",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "DefaultAddressLine1",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "DefaultAddressLine2",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "DefaultAddressPhone",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "DefaultAddressPostalCode",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "DefaultAddressRegion",
                table: "Users");
        }
    }
}
