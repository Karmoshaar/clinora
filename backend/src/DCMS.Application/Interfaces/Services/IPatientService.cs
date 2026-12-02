using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Application.DTOs.Patients;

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
}
