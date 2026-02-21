using JewelryShop.API.Application.DTOs.Orders;
using JewelryShop.API.Application.Services.Carts;
using JewelryShop.API.Application.Services.Orders;
using Microsoft.AspNetCore.Mvc;

namespace JewelryShop.API.Controllers;

[ApiController]
[Route("api/payments/stripe")]
public class PaymentsController : ControllerBase
{
    private readonly IPaymentService _paymentService;

    public PaymentsController(IPaymentService paymentService)
    {
        _paymentService = paymentService;
    }

    [HttpPost("checkout-session")]
    public async Task<ActionResult<CreateStripeCheckoutSessionResponse>> CreateCheckoutSession([FromBody] CreateStripeCheckoutSessionRequest request)
    {
        try
        {
            var result = await _paymentService.CreateStripeCheckoutSessionAsync(request);
            return Ok(result);
        }
        catch (OrderNotFoundException)
        {
            return NotFound(new { message = "Order not found." });
        }
        catch (InvalidOrderStatusForPaymentException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (NotEnoughStockException ex)
        {
            return Conflict(new
            {
                message = ex.Message,
                variantId = ex.VariantId,
                available = ex.Available
            });
        }
    }
}

