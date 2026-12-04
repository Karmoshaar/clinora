using DCMS.Application.DTOs.Lookups;
using DCMS.Application.Interfaces.Repositories;
using DCMS.Application.Interfaces.Services;

namespace DCMS.Application.Services;

internal sealed class LookupService : ILookupService
{
    private readonly ILookupRepository _lookupRepository;

    public LookupService(
        ILookupRepository lookupRepository)
    {
        _lookupRepository = lookupRepository;
    }

    public Task<IReadOnlyList<SpecialtyOptionDto>> GetSpecialtiesAsync(
        CancellationToken cancellationToken = default)
    {
        return _lookupRepository.GetSpecialtiesAsync(cancellationToken);
    }

    public Task<IReadOnlyList<MedicalConditionDto>>
        GetMedicalConditionsAsync(
            CancellationToken cancellationToken = default)
    {
        return _lookupRepository.GetMedicalConditionsAsync(
            cancellationToken);
    }

    public Task<IReadOnlyList<DoctorOptionDto>>
        GetDoctorOptionsAsync(
            CancellationToken cancellationToken = default)
    {
        return _lookupRepository.GetDoctorOptionsAsync(
            cancellationToken);
    }

    public Task<IReadOnlyList<ServiceOptionDto>>
        GetServicesAsync(
            CancellationToken cancellationToken = default)
    {
        return _lookupRepository.GetServicesAsync(
            cancellationToken);
    }
}
