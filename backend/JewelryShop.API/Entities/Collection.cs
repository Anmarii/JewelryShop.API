using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Entities;

public class Collection : BaseEntity
{
    [MaxLength(128)]
    public string Name { get; set; } = null!;

    [MaxLength(160)]
    public string Slug { get; set; } = null!;

    [MaxLength(512)]
    public string? Description { get; set; }

    public bool IsActive { get; set; } = true;

    public int SortOrder { get; set; } = 0;

    public List<ProductCollection> ProductCollections { get; set; } = new();
}