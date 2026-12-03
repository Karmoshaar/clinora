using System;
using System.Collections.Generic;
using System.Text;

using DCMS.Application.Common.Parameters;

namespace DCMS.Application.DTOs.Patients;

public sealed class PatientSearchParameters
    : PaginationParameters
{
    public string? Search { get; set; }

    public string? Gender { get; set; }
}