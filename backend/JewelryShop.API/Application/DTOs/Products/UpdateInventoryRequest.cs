using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Application.DTOs.Products;

public class UpdateInventoryRequest
{
    [Range(0, 1_000_000)]
    public int Quantity { get; set; }
}

