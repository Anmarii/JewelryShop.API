namespace JewelryShop.API.Application.DTOs.Common
{
    public class PagedResponse<T>
    {
        public required IReadOnlyList<T> Items { get; init; }
        public required int Page { get; init; }
        public required int PageSize { get; init; }
        public required int TotalItems { get; init; }

        public int TotalPages => PageSize <= 0 ? 0 : (int)Math.Ceiling((double)TotalItems / PageSize);
        public bool HasNext => TotalPages > 0 && Page < TotalPages;
        public bool HasPrevious => Page > 1;
    }
}

