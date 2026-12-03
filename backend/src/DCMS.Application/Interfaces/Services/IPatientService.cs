using System;
using System.Collections.Generic;
using System.Text;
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
}
