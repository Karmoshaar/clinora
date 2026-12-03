using System;
using System.Collections.Generic;
using System.Text;

using DCMS.Application.DTOs.Patients;
using DCMS.Application.Validators.Common;
using FluentValidation;

namespace DCMS.Application.Validators.Patients;

public sealed class PatientSearchParametersValidator
    : AbstractValidator<PatientSearchParameters>
{
    public PatientSearchParametersValidator()
    {
        Include(new PaginationParametersValidator());

        RuleFor(x => x.Search)
            .MaximumLength(150)
            .WithMessage(
                "Search term must not exceed 150 characters.");

        RuleFor(x => x.Gender)
            .Must(gender =>
                gender == "M" || gender == "F")
            .When(x => x.Gender is not null)
            .WithMessage(
                "Gender must be M or F.");
    }
}