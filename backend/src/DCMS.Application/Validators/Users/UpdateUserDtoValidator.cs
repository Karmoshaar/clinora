using DCMS.Application.DTOs.Users;
using DCMS.Domain.Enums;
using FluentValidation;

namespace DCMS.Application.Validators.Users;

public sealed class UpdateUserDtoValidator 
    : AbstractValidator<UpdateUserDto>
{
    public UpdateUserDtoValidator()
    {
        RuleFor(x => x.FullNameAr)
            .NotEmpty()
            .WithMessage("الاسم العربي مطلوب.")
            .MaximumLength(150)
            .WithMessage("الاسم العربي يجب ألا يتجاوز 150 حرفاً.");

        RuleFor(x => x.FullNameEn)
            .NotEmpty()
            .WithMessage("الاسم الإنجليزي مطلوب.")
            .MaximumLength(150)
            .WithMessage("الاسم الإنجليزي يجب ألا يتجاوز 150 حرفاً.");

        RuleFor(x => x.Email)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("البريد الإلكتروني مطلوب.")
            .MaximumLength(254)
            .WithMessage("البريد الإلكتروني يجب ألا يتجاوز 254 حرفاً.")
            .EmailAddress()
            .WithMessage("صيغة البريد الإلكتروني غير صحيحة.");

        RuleFor(x => x.Role)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("الدور مطلوب.")
            .Must(BeValidRole)
            .WithMessage("الدور المحدد غير صالح.");
    }

    private static bool BeValidRole(string role)
    {
        return Enum.GetNames<UserRole>()
            .Contains(
                role,
                StringComparer.OrdinalIgnoreCase);
    }
}
