using DCMS.API.Authorization;
using DCMS.API.RateLimiting;
using DCMS.Application.Common.Models;
using DCMS.Application.DTOs.Patients;
using DCMS.Application.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace DCMS.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
[EnableRateLimiting(RateLimitPolicies.Patients)]
public sealed class PatientsController : ControllerBase
{
    private readonly IPatientService _patientService;

    public PatientsController(
        IPatientService patientService)
    {
        _patientService = patientService;
    }

    // POST: api/patients

    [Authorize(Policy = AuthorizationPolicies.PatientWrite)]
    [HttpPost]
    public async Task<ActionResult<PatientDto>> Create(
        [FromBody] CreatePatientDto dto,
        CancellationToken cancellationToken)
    {
        var patient = await _patientService.CreateAsync(
            dto,
            cancellationToken);

        return CreatedAtAction(
            nameof(GetById),
            new { id = patient.PatientId },
            patient);
    }

    // GET: api/patients/5

    [Authorize(Policy = AuthorizationPolicies.PatientRead)]
    [HttpGet("{id:int:min(1)}")]
    public async Task<ActionResult<PatientDto>> GetById(
        [FromRoute] int id,
        CancellationToken cancellationToken)
    {
        var patient = await _patientService.GetByIdAsync(
            id,
            cancellationToken);

        if (patient is null)
        {
            return NotFound(new ProblemDetails
            {
                Status = StatusCodes.Status404NotFound,
                Title = "المريض غير موجود",
                Detail = "المريض المطلوب غير موجود."
            });
        }

        return Ok(patient);
    }

    // PUT: api/patients/5

    [Authorize(Policy = AuthorizationPolicies.PatientWrite)]
    [HttpPut("{id:int:min(1)}")]
    public async Task<ActionResult<PatientDto>> Update(
        [FromRoute] int id,
        [FromBody] UpdatePatientDto dto,
        CancellationToken cancellationToken)
    {
        var patient = await _patientService.UpdateAsync(
            id,
            dto,
            cancellationToken);

        if (patient is null)
        {
            return NotFound(new ProblemDetails
            {
                Status = StatusCodes.Status404NotFound,
                Title = "المريض غير موجود",
                Detail = "المريض المطلوب غير موجود."
            });
        }

        return Ok(patient);
    }

    // GET: api/patients

    [Authorize(Policy = AuthorizationPolicies.PatientRead)]
    [HttpGet]
    public async Task<ActionResult<
        PagedResult<PatientSummaryDto>>> Search(
        [FromQuery] PatientSearchParameters parameters,
        CancellationToken cancellationToken)
    {
        var result = await _patientService.SearchAsync(
            parameters,
            cancellationToken);

        return Ok(result);
    }

    // PUT: api/patients/5/conditions

    [Authorize(Policy = AuthorizationPolicies.PatientRead)]
    [HttpPut("{id:int:min(1)}/conditions")]
    public async Task<IActionResult> UpdateConditions(
        [FromRoute] int id,
        [FromBody] UpdatePatientConditionsDto dto,
        CancellationToken cancellationToken)
    {
        await _patientService.UpdateConditionsAsync(
            id,
            dto,
            cancellationToken);

        return NoContent();
    }
}