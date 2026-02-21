using JewelryShop.API.Application.Services.Orders;
using Microsoft.AspNetCore.Mvc;

namespace JewelryShop.API.Controllers;

[ApiController]
[Route("api/webhooks/stripe")]
public class WebhooksController : ControllerBase
{
    private readonly IPaymentService _paymentService;

    public WebhooksController(IPaymentService paymentService)
    {
        _paymentService = paymentService;
    }

    [HttpPost]
    public async Task<IActionResult> StripeWebhook()
    {
        using var reader = new StreamReader(Request.Body);
        var payload = await reader.ReadToEndAsync();
        var signature = Request.Headers["Stripe-Signature"].FirstOrDefault();

        try
        {
            await _paymentService.HandleStripeWebhookAsync(payload, signature);
            return Ok();
        }
        catch (StripeWebhookPayloadException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}

