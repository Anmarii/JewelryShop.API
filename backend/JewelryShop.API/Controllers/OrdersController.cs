using JewelryShop.API.Application.DTOs.Common;
using JewelryShop.API.Application.DTOs.Orders;
using JewelryShop.API.Application.Services.Carts;
using JewelryShop.API.Application.Services.Orders;
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("api/orders")]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orderService;

    public OrdersController(IOrderService orderService)
    {
        _orderService = orderService;
    }

    [HttpPost("checkout")]
    public async Task<ActionResult<OrderDetailsResponse>> Checkout([FromBody] CheckoutOrderRequest request)
    {
        try
        {
            var created = await _orderService.CheckoutAsync(request);
            return CreatedAtAction(nameof(GetById), new { orderId = created.Id }, created);
        }
        catch (CartNotFoundException)
        {
            return NotFound(new { message = "Cart not found." });
        }
        catch (CartEmptyException)
        {
            return BadRequest(new { message = "Cart is empty." });
        }
        catch (VariantNotFoundException)
        {
            return NotFound(new { message = "Variant not found." });
        }
        catch (InactiveProductException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (NotEnoughStockException ex)
        {
            return Conflict(new { message = ex.Message, available = ex.Available });
        }
    }

    [HttpGet("{orderId:guid}")]
    public async Task<ActionResult<OrderDetailsResponse>> GetById(Guid orderId)
    {
        var order = await _orderService.GetOrderAsync(orderId);
        if (order is null)
            return NotFound();

        return Ok(order);
    }

    [HttpGet]
    public async Task<ActionResult<PagedResponse<OrderListItemResponse>>> GetOrders(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 12)
    {
        var result = await _orderService.GetOrdersAsync(page, pageSize);
        return Ok(result);
    }
}
