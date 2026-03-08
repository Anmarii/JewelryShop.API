using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Entities;

public class AppUser : BaseEntity
{
    [MaxLength(256)]
    public string Email { get; set; } = null!;

    [MaxLength(128)]
    public string DisplayName { get; set; } = null!;

    // PBKDF2 (bezpieczne)
    [MaxLength(512)]
    public string PasswordHash { get; set; } = null!;

    [MaxLength(256)]
    public string PasswordSalt { get; set; } = null!;

    [MaxLength(128)]
    public string? DefaultAddressFullName { get; set; }

    [MaxLength(128)]
    public string? DefaultAddressCompany { get; set; }

    [MaxLength(128)]
    public string? DefaultAddressLine1 { get; set; }

    [MaxLength(128)]
    public string? DefaultAddressLine2 { get; set; }

    [MaxLength(64)]
    public string? DefaultAddressPostalCode { get; set; }

    [MaxLength(128)]
    public string? DefaultAddressCity { get; set; }

    [MaxLength(128)]
    public string? DefaultAddressCountry { get; set; }

    [MaxLength(128)]
    public string? DefaultAddressRegion { get; set; }

    [MaxLength(32)]
    public string? DefaultAddressPhone { get; set; }
}
