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
                "عبارة البحث يجب ألا تتجاوز 256 حرفاً.");

        RuleFor(x => x.Role)
            .Must(BeValidRole)
            .WithMessage(
                "الدور المحدد غير صالح.")
            .When(x => x.Role is not null);

        RuleFor(x => x.PageNumber)
            .InclusiveBetween(1, 100_000)
            .WithMessage(
                "رقم الصفحة يجب أن يكون بين 1 و{To}.");

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, 100)
            .WithMessage(
                "حجم الصفحة يجب أن يكون بين 1 و{To}.");
    }

    private static bool BeValidRole(string? role)
    {
        return Enum.GetNames<UserRole>()
            .Contains(
                role,
                StringComparer.OrdinalIgnoreCase);
    }
}
