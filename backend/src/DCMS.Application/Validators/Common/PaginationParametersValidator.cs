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
                "Page number must be between 1 and 100000.");

        RuleFor(x => x.PageSize)
            .InclusiveBetween(
                1,
                PaginationParameters.MaxPageSize)
            .WithMessage(
                "Page size must be between 1 and 100.");
    }
}
