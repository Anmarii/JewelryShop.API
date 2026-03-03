using JewelryShop.API.Application.DTOs.Payments;
using JewelryShop.API.Application.Services.Payments;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace JewelryShop.API.Controllers;

[ApiController]
[Route("api/payments")]
public class PaymentsController : ControllerBase
{
    private readonly IPaymentService _paymentService;
    private readonly IPaymentProviderResolver _resolver;

    public PaymentsController(IPaymentService paymentService, IPaymentProviderResolver resolver)
    {
        _paymentService = paymentService;
        _resolver = resolver;
    }

    [HttpPost("start")]
    [AllowAnonymous]
    public async Task<ActionResult<StartPaymentResponse>> Start([FromBody] StartPaymentRequest request)
    {
        var result = await _paymentService.StartAsync(request);
        return Ok(result);
    }


    

    [HttpPost("stripe/webhook")]
    [AllowAnonymous]
    public async Task<IActionResult> StripeWebhook([FromServices] ILogger<PaymentsController> logger)
    {
        logger.LogWarning("=== STRIPE WEBHOOK HIT === {Time} Path={Path}", DateTime.UtcNow, Request.Path);

        var payload = await new StreamReader(Request.Body).ReadToEndAsync();
        var sig = Request.Headers["Stripe-Signature"].FirstOrDefault();

        logger.LogWarning("Stripe-Signature present: {Present}, payloadLength={Len}", sig is not null, payload.Length);

        var headers = new Dictionary<string, string>();
        if (sig is not null) headers["Stripe-Signature"] = sig;

        try
        {
            var provider = _resolver.Resolve("stripe");
            await provider.HandleWebhookAsync(payload, headers);
            return Ok();
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "WEBHOOK ERROR");
            return StatusCode(500);
        }
    }

    [HttpPost("paypal/webhook")]
    [AllowAnonymous]
    public async Task<IActionResult> PayPalWebhook()
    {
        var payload = await new StreamReader(Request.Body).ReadToEndAsync();
        var headers = Request.Headers.ToDictionary(k => k.Key, v => v.Value.ToString());

        var provider = _resolver.Resolve("paypal");
        await provider.HandleWebhookAsync(payload, headers);

        return Ok();
    }
}