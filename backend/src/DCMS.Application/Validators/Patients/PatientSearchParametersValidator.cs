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
                "عبارة البحث يجب ألا تتجاوز 150 حرفاً.");

        RuleFor(x => x.Gender)
            .Must(gender =>
                gender == "M" || gender == "F")
            .When(x => x.Gender is not null)
            .WithMessage(
                "قيمة الجنس يجب أن تكون M أو F.");
    }
}
