using System;
using System.Collections.Generic;
using System.Text;

namespace DCMS.Application.DTOs.Patients;

public sealed class UpdatePatientDto
{
    public string FullName { get; init; } = string.Empty;

    public string? NationalId { get; init; }

    public string Phone { get; init; } = string.Empty;

    public DateOnly DateOfBirth { get; init; }

    public string Gender { get; init; } = string.Empty;

    public string? Address { get; init; }
}
