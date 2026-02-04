using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Application.DTOs.Carts;

public class UpdateCartItemQuantityRequest
{
    [Range(1, 1000)]
    public int Quantity { get; set; }
}
