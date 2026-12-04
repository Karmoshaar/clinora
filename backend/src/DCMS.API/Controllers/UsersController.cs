using DCMS.API.Authorization;
using DCMS.Application.Common.Models;
using DCMS.Application.DTOs.Users;
using DCMS.Application.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DCMS.API.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Policy = AuthorizationPolicies.AdminOnly)]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class UsersController : ControllerBase
{
    private readonly IUserService _userService;

    public UsersController(IUserService userService)
    {
        _userService = userService;
    }

    // GET: api/users
    [HttpGet]
    public async Task<ActionResult<PagedResult<UserDto>>> Search(
        [FromQuery] UserQueryDto query,
        CancellationToken cancellationToken)
    {
        var result = await _userService.SearchAsync(
            query,
            cancellationToken);

        return Ok(result);
    }

    // GET: api/users/1
    [HttpGet("{id:int:min(1)}")]
    public async Task<ActionResult<UserDto>> GetById(
        int id,
        CancellationToken cancellationToken)
    {
        var result = await _userService.GetByIdAsync(
            id,
            cancellationToken);

        return Ok(result);
    }

    // POST: api/users
    [HttpPost]
    public async Task<ActionResult<UserDto>> Create(
        [FromBody] CreateUserDto dto,
        CancellationToken cancellationToken)
    {
        if (!TryGetCurrentUserId(out var currentUserId))
        {
            return Unauthorized();
        }

        var result = await _userService.CreateAsync(
            currentUserId,
            dto,
            cancellationToken);

        return CreatedAtAction(
            nameof(GetById),
            new { id = result.UserId },
            result);
    }

    // PUT: api/users/1
    [HttpPut("{id:int:min(1)}")]
    public async Task<ActionResult<UserDto>> Update(
        int id,
        [FromBody] UpdateUserDto dto,
        CancellationToken cancellationToken)
    {
        if (!TryGetCurrentUserId(out var currentUserId))
        {
            return Unauthorized();
        }

        var result = await _userService.UpdateAsync(
            id,
            currentUserId,
            dto,
            cancellationToken);

        return Ok(result);
    }

    // PATCH: api/users/1/status
    [HttpPatch("{id:int:min(1)}/status")]
    public async Task<IActionResult> UpdateStatus(
        int id,
        [FromBody] UpdateUserStatusDto dto,
        CancellationToken cancellationToken)
    {
        if (!TryGetCurrentUserId(out var currentUserId))
        {
            return Unauthorized();
        }

        await _userService.UpdateStatusAsync(
            id,
            currentUserId,
            dto,
            cancellationToken);

        return NoContent();
    }

    // Extract authenticated user ID from JWT
    private bool TryGetCurrentUserId(out int userId)
    {
        var claim = User.FindFirst("sub")?.Value;

        return int.TryParse(claim, out userId)
            && userId > 0;
    }
}