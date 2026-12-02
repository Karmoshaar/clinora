using DCMS.Application.DTOs.Patients;
using DCMS.Application.Interfaces.Services;
using Microsoft.AspNetCore.Mvc;

namespace DCMS.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class PatientsController : ControllerBase
{
    private readonly IPatientService _patientService;

    public PatientsController(
        IPatientService patientService)
    {
        _patientService = patientService;
    }

    // POST: api/patients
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
                Title = "Patient Not Found",
                Detail = "The requested patient was not found."
            });
        }

        return Ok(patient);
    }

    // PUT: api/patients/5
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
                Title = "Patient Not Found",
                Detail = "The requested patient was not found."
            });
        }

        return Ok(patient);
    }
}