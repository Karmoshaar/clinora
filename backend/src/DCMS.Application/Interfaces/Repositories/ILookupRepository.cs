using DCMS.Application.DTOs.Lookups;

namespace DCMS.Application.Interfaces.Repositories;

public interface ILookupRepository
{
    Task<IReadOnlyList<SpecialtyOptionDto>> GetSpecialtiesAsync(
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<MedicalConditionDto>>
        GetMedicalConditionsAsync(
            CancellationToken cancellationToken = default);

    Task<IReadOnlyList<DoctorOptionDto>>
        GetDoctorOptionsAsync(
            CancellationToken cancellationToken = default);

    Task<IReadOnlyList<ServiceOptionDto>>
        GetServicesAsync(
            CancellationToken cancellationToken = default);
}
