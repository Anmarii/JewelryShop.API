using JewelryShop.API.Application.DTOs.Orders;
using JewelryShop.API.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace JewelryShop.API.Controllers;

[ApiController]
[Route("api/shipping-methods")]
public class ShippingMethodsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ShippingMethodsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<List<ShippingMethodResponse>>> Get()
    {
        var methods = await _db.ShippingMethods.AsNoTracking()
            .Where(x => x.IsActive)
            .OrderBy(x => x.Price)
            .Select(x => new ShippingMethodResponse
            {
                Code = x.Code,
                Name = x.Name,
                Description = x.Description,
                Price = x.Price,
                EstimatedDaysMin = x.EstimatedDaysMin,
                EstimatedDaysMax = x.EstimatedDaysMax,
                Carrier = x.Carrier,
                SupportsPickupPoint = x.SupportsPickupPoint
            })
            .ToListAsync();

        return Ok(methods);
    }
}