using System.Security.Claims;
using DCMS.API.Authorization;
using DCMS.Application.DTOs.Appointments;
using DCMS.Application.Interfaces.Services;
using DCMS.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DCMS.API.Controllers;

[ApiController]
[Route("api/appointments")]
[Authorize(Policy = AuthorizationPolicies.AppointmentRead)]
public sealed class AppointmentsController(IAppointmentService appointments) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<AppointmentDto>>> List(
        [FromQuery] AppointmentQueryDto query, CancellationToken cancellationToken)
    {
        if (!TryGetActor(out var userId, out var role))
        {
            return Unauthorized();
        }

        return Ok(await appointments.SearchAsync(query, userId, role, cancellationToken));
    }

    [HttpPost]
    [Authorize(Policy = AuthorizationPolicies.AppointmentWrite)]
    [ProducesResponseType(typeof(AppointmentDto), StatusCodes.Status201Created)]
    public async Task<ActionResult<AppointmentDto>> Create(
        [FromBody] AppointmentUpsertDto request, CancellationToken cancellationToken)
    {
        if (!TryGetActor(out var userId, out _))
        {
            return Unauthorized();
        }

        var result = await appointments.BookAsync(null, request, userId, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpPut("{id:int:min(1)}")]
    [Authorize(Policy = AuthorizationPolicies.AppointmentWrite)]
    public async Task<ActionResult<AppointmentDto>> Update(
        int id, [FromBody] AppointmentUpsertDto request, CancellationToken cancellationToken)
    {
        if (!TryGetActor(out var userId, out _))
        {
            return Unauthorized();
        }

        return Ok(await appointments.BookAsync(id, request, userId, cancellationToken));
    }

    [HttpPatch("{id:int:min(1)}/status")]
    public async Task<ActionResult<AppointmentDto>> UpdateStatus(
        int id, [FromBody] UpdateAppointmentStatusDto request, CancellationToken cancellationToken)
    {
        if (!TryGetActor(out var userId, out var role))
        {
            return Unauthorized();
        }

        return Ok(await appointments.UpdateStatusAsync(id, request, userId, role, cancellationToken));
    }

    private bool TryGetActor(out int userId, out UserRole role)
    {
        var validRole = Enum.TryParse(User.FindFirstValue("role"), out role);
        return int.TryParse(User.FindFirstValue("sub"), out userId) && userId > 0 && validRole;
    }
}
