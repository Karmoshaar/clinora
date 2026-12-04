using DCMS.Domain.Entities;
using DCMS.Application.Common.Models;
using DCMS.Application.DTOs.Patients;

namespace DCMS.Application.Interfaces.Repositories;

public interface IPatientRepository : IRepository<Patient>
{
    Task<Patient?> GetWithMedicalConditionsAsync(
        int patientId,
        CancellationToken cancellationToken = default);

    Task<PagedResult<PatientSummaryDto>> SearchAsync(
        PatientSearchParameters parameters,
        CancellationToken cancellationToken = default);

    Task<PatientDto?> GetDetailsAsync(
        int patientId,
        CancellationToken cancellationToken = default);
}