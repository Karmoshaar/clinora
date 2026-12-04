using DCMS.API.Authorization;
using DCMS.Application.DTOs.Lookups;
using DCMS.Application.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DCMS.API.Controllers;

[ApiController]
[Route("api")]
[Authorize(Policy = AuthorizationPolicies.PatientRead)]
public sealed class LookupController : ControllerBase
{
    private readonly ILookupService _lookupService;

    public LookupController(
        ILookupService lookupService)
    {
        _lookupService = lookupService;
    }

    [HttpGet("specialties")]
    public async Task<ActionResult<IReadOnlyList<SpecialtyOptionDto>>>
        GetSpecialties(CancellationToken cancellationToken)
    {
        return Ok(await _lookupService.GetSpecialtiesAsync(cancellationToken));
    }

    // GET: api/medical-conditions
    [HttpGet("medical-conditions")]
    public async Task<ActionResult<
        IReadOnlyList<MedicalConditionDto>>>
        GetMedicalConditions(
            CancellationToken cancellationToken)
    {
        var result =
            await _lookupService.GetMedicalConditionsAsync(
                cancellationToken);

        return Ok(result);
    }

    // GET: api/doctors/options
    [HttpGet("doctors/options")]
    public async Task<ActionResult<
        IReadOnlyList<DoctorOptionDto>>>
        GetDoctorOptions(
            CancellationToken cancellationToken)
    {
        var result =
            await _lookupService.GetDoctorOptionsAsync(
                cancellationToken);

        return Ok(result);
    }

    // GET: api/services
    [HttpGet("services")]
    public async Task<ActionResult<
        IReadOnlyList<ServiceOptionDto>>>
        GetServices(
            CancellationToken cancellationToken)
    {
        var result =
            await _lookupService.GetServicesAsync(
                cancellationToken);

        return Ok(result);
    }
}
