using JewelryShop.API.Application.Auth;
using JewelryShop.API.Application.DTOs.Common;
using JewelryShop.API.Application.DTOs.Orders;
using JewelryShop.API.Data;
using JewelryShop.API.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace JewelryShop.API.Controllers;

[ApiController]
[Route("api/admin/orders")]
[Authorize(Roles = AuthRoles.Admin)]
public class AdminOrdersController : ControllerBase
{
    private readonly AppDbContext _db;

    public AdminOrdersController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResponse<AdminOrderListItemResponse>>> GetList(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? status = null)
    {
        if (page < 1) page = 1;
        if (pageSize < 1) pageSize = 20;
        if (pageSize > 100) pageSize = 100;

        var query = _db.Orders.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<OrderStatus>(status, true, out var parsedStatus))
        {
            query = query.Where(o => o.Status == parsedStatus);
        }

        query = query.OrderByDescending(o => o.CreatedAt);

        var totalItems = await query.CountAsync();
        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(o => new AdminOrderListItemResponse
            {
                Id = o.Id,
                Status = o.Status.ToString(),
                Currency = o.Currency,
                TotalAmount = o.TotalAmount,
                TotalQuantity = o.TotalQuantity,
                CreatedAt = o.CreatedAt,
                CustomerEmail = o.CustomerEmail,
                CustomerName = o.CustomerName
            })
            .ToListAsync();

        return Ok(new PagedResponse<AdminOrderListItemResponse>
        {
            Page = page,
            PageSize = pageSize,
            TotalItems = totalItems,
            Items = items
        });
    }

    [HttpPatch("{orderId:guid}/status")]
    public async Task<ActionResult<OrderDetailsResponse>> UpdateStatus(Guid orderId, [FromBody] UpdateOrderStatusRequest request)
    {
        if (!Enum.TryParse<OrderStatus>(request.Status, true, out var parsedStatus))
        {
            return BadRequest(new { message = "Invalid order status." });
        }

        var order = await _db.Orders.FirstOrDefaultAsync(o => o.Id == orderId);
        if (order is null) return NotFound();

        order.Status = parsedStatus;
        order.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        var details = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Where(o => o.Id == orderId)
            .Select(o => new OrderDetailsResponse
            {
                Id = o.Id,
                Status = o.Status.ToString(),
                Currency = o.Currency,
                TotalAmount = o.TotalAmount,
                TotalQuantity = o.TotalQuantity,
                CreatedAt = o.CreatedAt,
                CustomerEmail = o.CustomerEmail,
                CustomerName = o.CustomerName,
                Items = o.Items.Select(i => new OrderItemResponse
                {
                    Id = i.Id,
                    ProductVariantId = i.ProductVariantId,
                    Quantity = i.Quantity,
                    UnitPriceSnapshot = i.UnitPriceSnapshot,
                    LineTotalSnapshot = i.LineTotalSnapshot,
                    ProductNameSnapshot = i.ProductNameSnapshot,
                    SkuSnapshot = i.SkuSnapshot,
                    VariantAttributesSnapshot = i.VariantAttributesSnapshot
                }).ToList()
            })
            .FirstAsync();

        return Ok(details);
    }
}