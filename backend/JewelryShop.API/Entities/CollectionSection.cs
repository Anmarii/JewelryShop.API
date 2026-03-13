using System.ComponentModel.DataAnnotations;

namespace JewelryShop.API.Entities;

public class CollectionSection : BaseEntity
{
    public Guid CollectionId { get; set; }
    public Collection Collection { get; set; } = null!;

    [MaxLength(160)]
    public string Title { get; set; } = null!;

    [MaxLength(4000)]
    public string Content { get; set; } = null!;

    [MaxLength(1024)]
    public string? ImageUrl { get; set; }

    [MaxLength(16)]
    public string Layout { get; set; } = "image-left";

    public int SortOrder { get; set; } = 0;
}