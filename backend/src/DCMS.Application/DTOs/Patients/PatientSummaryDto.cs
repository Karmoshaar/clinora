using System;
using System.Collections.Generic;
using System.Text;
namespace DCMS.Application.DTOs.Patients;

public sealed class PatientSummaryDto
{
    public int PatientId { get; init; }

    public string FullName { get; init; } = string.Empty;

    public string Phone { get; init; } = string.Empty;
}