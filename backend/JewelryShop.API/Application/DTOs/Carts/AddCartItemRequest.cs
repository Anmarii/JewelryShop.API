using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Application.DTOs.Carts;

public class AddCartItemRequest
{
    [Required]
    public Guid ProductVariantId { get; set; }

    [Range(1, 1000)]
    public int Quantity { get; set; }
}
