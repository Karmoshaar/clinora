using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Application.Common.Parameters;
using FluentValidation;

namespace DCMS.Application.Validators.Common;

public sealed class PaginationParametersValidator
    : AbstractValidator<PaginationParameters>
{
    public PaginationParametersValidator()
    {
        RuleFor(x => x.PageNumber)
            .InclusiveBetween(
                1,
                PaginationParameters.MaxPageNumber)
            .WithMessage(
                "رقم الصفحة يجب أن يكون بين 1 و{To}.");

        RuleFor(x => x.PageSize)
            .InclusiveBetween(
                1,
                PaginationParameters.MaxPageSize)
            .WithMessage(
                "حجم الصفحة يجب أن يكون بين 1 و{To}.");
    }
}
