using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Entities;

public class CollectionMedia : BaseEntity
{
    public Guid CollectionId { get; set; }
    public Collection Collection { get; set; } = null!;

    [MaxLength(1024)]
    public string ImageUrl { get; set; } = null!;

    [MaxLength(256)]
    public string? AltText { get; set; }

    [MaxLength(512)]
    public string? Caption { get; set; }

    public int SortOrder { get; set; } = 0;
}