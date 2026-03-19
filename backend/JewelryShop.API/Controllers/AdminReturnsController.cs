using JewelryShop.API.Application.Auth;
using JewelryShop.API.Application.DTOs.Returns;
using JewelryShop.API.Application.Services.Returns;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace JewelryShop.API.Controllers;

[ApiController]
[Route("api/admin/returns")]
[Authorize(Policy = "AdminOnly")]
public class AdminReturnsController : ControllerBase
{
    private readonly IReturnService _returns;

    public AdminReturnsController(IReturnService returnsService)
    {
        _returns = returnsService;
    }

    [HttpGet]
    public async Task<ActionResult> Get(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? status = null,
        [FromQuery] string? search = null)
    {
        var result = await _returns.GetAdminReturnsAsync(page, pageSize, status, search);
        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ReturnRequestDetailsDto>> GetById(Guid id)
    {
        var result = await _returns.GetAdminReturnByIdAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPatch("{id:guid}/status")]
    public async Task<ActionResult<ReturnRequestDetailsDto>> UpdateStatus(Guid id, [FromBody] UpdateReturnStatusDto request)
    {
        try
        {
            var result = await _returns.UpdateStatusAsync(id, request, "admin");
            return Ok(result);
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

    [HttpPost("{id:guid}/inspect")]
    public async Task<ActionResult<ReturnRequestDetailsDto>> InspectLine(Guid id, [FromBody] InspectReturnLineDto request)
    {
        try
        {
            var result = await _returns.InspectLineAsync(id, request, "admin");
            return Ok(result);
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

    [HttpPost("{id:guid}/refund")]
    public async Task<ActionResult<ReturnRequestDetailsDto>> Refund(Guid id, [FromBody] TriggerRefundDto request)
    {
        try
        {
            var result = await _returns.TriggerRefundAsync(id, request, "admin");
            return Ok(result);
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