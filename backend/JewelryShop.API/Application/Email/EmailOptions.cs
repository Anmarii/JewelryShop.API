namespace JewelryShop.API.Application.Email;

public sealed class EmailOptions
{
    public const string SectionName = "Email";

    public string Provider { get; set; } = "Smtp";

    public string SmtpHost { get; set; } = "localhost";
    public int SmtpPort { get; set; } = 1025;

    public string User { get; set; } = "";
    public string Password { get; set; } = "";

    public string FromEmail { get; set; } = "no-reply@jewelryshop.local";
    public string FromName { get; set; } = "JewelryShop";
}