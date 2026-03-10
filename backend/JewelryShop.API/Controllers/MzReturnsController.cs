using JewelryShop.API.Application.Auth;
using JewelryShop.API.Application.DTOs.Returns;
using JewelryShop.API.Application.Services.Returns;
using JewelryShop.API.Utils;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace JewelryShop.API.Controllers;

[ApiController]
[Route("api/account")]
[Authorize(Roles = AuthRoles.Customer + "," + AuthRoles.Admin)]
public class MyReturnsController : ControllerBase
{
    private readonly IReturnService _returns;

    public MyReturnsController(IReturnService returnsService)
    {
        _returns = returnsService;
    }

    [HttpGet("returns")]
    public async Task<ActionResult> GetMyReturns([FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();

        var result = await _returns.GetMyReturnsAsync(userId.Value, page, pageSize);
        return Ok(result);
    }

    [HttpGet("returns/{id:guid}")]
    public async Task<ActionResult<ReturnRequestDetailsDto>> GetMyReturn(Guid id)
    {
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();

        var result = await _returns.GetMyReturnByIdAsync(userId.Value, id);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPost("orders/{orderId:guid}/returns")]
    public async Task<ActionResult<ReturnRequestDetailsDto>> Create(Guid orderId, [FromBody] CreateReturnRequestDto request)
    {
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();

        try
        {
            var created = await _returns.CreateReturnRequestAsync(userId.Value, orderId, request);
            return Ok(created);
        }
        catch (ReturnValidationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("returns/{id:guid}/cancel")]
    public async Task<ActionResult> Cancel(Guid id)
    {
        var userId = User.GetUserId();
        if (userId is null) return Unauthorized();

        try
        {
            await _returns.CancelByCustomerAsync(userId.Value, id);
            return NoContent();
        }
        catch (ReturnNotFoundException)
        {
            return NotFound();
        }
        catch (ReturnValidationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
