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
}
