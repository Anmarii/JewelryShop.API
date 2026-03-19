using JewelryShop.API.Application.DTOs.Common;
using JewelryShop.API.Application.DTOs.Returns;

namespace JewelryShop.API.Application.Services.Returns;

public interface IReturnService
{
    Task<ReturnRequestDetailsDto> CreateReturnRequestAsync(Guid userId, Guid orderId, CreateReturnRequestDto request);
    Task<PagedResponse<ReturnRequestListItemDto>> GetMyReturnsAsync(Guid userId, int page, int pageSize);
    Task<ReturnRequestDetailsDto?> GetMyReturnByIdAsync(Guid userId, Guid returnId);
    Task<PagedResponse<ReturnRequestListItemDto>> GetAdminReturnsAsync(int page, int pageSize, string? status, string? search);
    Task<ReturnRequestDetailsDto?> GetAdminReturnByIdAsync(Guid returnId);
    Task<ReturnRequestDetailsDto> UpdateStatusAsync(Guid returnId, UpdateReturnStatusDto request, string actor);
    Task<ReturnRequestDetailsDto> InspectLineAsync(Guid returnId, InspectReturnLineDto request, string actor);
    Task<ReturnRequestDetailsDto> TriggerRefundAsync(Guid returnId, TriggerRefundDto request, string actor);
    Task CancelByCustomerAsync(Guid userId, Guid returnId);
}