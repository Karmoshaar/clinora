using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Application.DTOs.Users;
using DCMS.Domain.Enums;
using FluentValidation;

namespace DCMS.Application.Validators.Users;

public sealed class UserQueryDtoValidator
    : AbstractValidator<UserQueryDto>
{
    public UserQueryDtoValidator()
    {
        RuleFor(x => x.Search)
            .MaximumLength(256)
            .WithMessage(
                "Search must not exceed 256 characters.");

        RuleFor(x => x.Role)
            .Must(BeValidRole)
            .WithMessage(
                "Role must be Admin, Receptionist or Doctor.")
            .When(x => x.Role is not null);

        RuleFor(x => x.PageNumber)
            .InclusiveBetween(1, 100_000)
            .WithMessage(
                "Page number must be between 1 and 100000.");

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, 100)
            .WithMessage(
                "Page size must be between 1 and 100.");
    }

    private static bool BeValidRole(string? role)
    {
        return Enum.GetNames<UserRole>()
            .Contains(
                role,
                StringComparer.OrdinalIgnoreCase);
    }
}
