using JewelryShop.API.Application.Auth;
using JewelryShop.API.Application.DTOs.Common;
using JewelryShop.API.Application.DTOs.Orders;
using JewelryShop.API.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using JewelryShop.API.Utils;

namespace JewelryShop.API.Controllers;

[ApiController]
[Route("api/account/orders")]
[Authorize(Roles = AuthRoles.Customer + "," + AuthRoles.Admin)]
public class MyOrdersController : ControllerBase
{
    private readonly AppDbContext _db;

    public MyOrdersController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResponse<MyOrderListItemResponse>>> Get([FromQuery] int page = 1, [FromQuery] int pageSize = 10)
    {
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();

        if (page < 1) page = 1;
        if (pageSize < 1) pageSize = 10;
        if (pageSize > 50) pageSize = 50;

        var query = _db.Orders.AsNoTracking()
            .Where(o => o.UserId == userId.Value)
            .OrderByDescending(o => o.CreatedAt);

        var total = await query.CountAsync();

        var items = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(o => new MyOrderListItemResponse
            {
                Id = o.Id,
                Status = o.Status.ToString(),
                Currency = o.Currency,
                TotalAmount = o.TotalAmount,
                TotalQuantity = o.TotalQuantity,
                CreatedAt = o.CreatedAt
            })
            .ToListAsync();

        return Ok(new PagedResponse<MyOrderListItemResponse>
        {
            Page = page,
            PageSize = pageSize,
            TotalItems = total,
            Items = items
        });
    }
}