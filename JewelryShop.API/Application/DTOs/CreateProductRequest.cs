namespace JewelryShop.API.Application.DTOs
{
    public class CreateProductRequest
    {
        public string Name { get; set; } = null!;
        public string? Description { get; set; }

        // MVP: cena i ilość przychodzą „na produkt”,
        // ale fizycznie trafią na wariant + magazyn
        public decimal Price { get; set; }
        public int Quantity { get; set; }
    }
}
