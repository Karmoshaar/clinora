using DCMS.Application.DTOs.Patients;
using DCMS.Application.Common.Models;

namespace DCMS.Application.Interfaces.Services;

public interface IPatientService
{
    Task<PatientDto> CreateAsync(
        CreatePatientDto dto,
        CancellationToken cancellationToken = default);

    Task<PatientDto?> UpdateAsync(
        int patientId,
        UpdatePatientDto dto,
        CancellationToken cancellationToken = default);

    Task<PatientDto?> GetByIdAsync(
        int patientId,
        CancellationToken cancellationToken = default);

    Task<PagedResult<PatientSummaryDto>> SearchAsync(
        PatientSearchParameters parameters,
        CancellationToken cancellationToken = default);

    Task UpdateConditionsAsync(
        int patientId,
        UpdatePatientConditionsDto dto,
        CancellationToken cancellationToken = default);
}