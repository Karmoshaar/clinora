using DCMS.Application.DTOs.Users;
using DCMS.Domain.Enums;
using FluentValidation;

namespace DCMS.Application.Validators.Users;

public sealed class CreateUserDtoValidator
    : AbstractValidator<CreateUserDto>
{
    public CreateUserDtoValidator()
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
            .WithMessage("البريد الإلكتروني غير صالح.");

        RuleFor(x => x.Password)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("كلمة المرور مطلوبة.")
            .MinimumLength(12)
            .WithMessage("كلمة المرور يجب ألا تقل عن 12 حرفاً.")
            .MaximumLength(128)
            .WithMessage("كلمة المرور يجب ألا تتجاوز 128 حرفاً.");

        RuleFor(x => x.Role)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("الدور مطلوب.")
            .Must(BeValidRole)
            .WithMessage("الدور المحدد غير صالح.");

        // Doctor profile validation

        When(IsDoctor, () =>
        {
            RuleFor(x => x.SpecialtyId)
                .Cascade(CascadeMode.Stop)
                .NotNull()
                .WithMessage("التخصص الطبي مطلوب.")
                .GreaterThan(0)
                .WithMessage("التخصص الطبي غير صالح.");

            RuleFor(x => x.LicenseNumber)
                .Cascade(CascadeMode.Stop)
                .NotEmpty()
                .WithMessage("رقم الترخيص مطلوب.")
                .MaximumLength(50)
                .WithMessage("رقم الترخيص يجب ألا يتجاوز 50 حرفاً.");

            RuleFor(x => x.Phone)
                .Cascade(CascadeMode.Stop)
                .NotEmpty()
                .WithMessage("رقم هاتف الطبيب مطلوب.")
                .MaximumLength(20)
                .WithMessage("رقم الهاتف يجب ألا يتجاوز 20 حرفاً.")
                .Matches(@"^\+?[0-9]{7,19}$")
                .WithMessage("رقم الهاتف غير صالح.");

            RuleFor(x => x.ConsultationFee)
                .Cascade(CascadeMode.Stop)
                .NotNull()
                .WithMessage("رسوم الكشف مطلوبة.")
                .InclusiveBetween(0m, 99999999.99m)
                .WithMessage("رسوم الكشف يجب أن تكون بين 0 و99999999.99.")
                .PrecisionScale(10, 2, true)
                .WithMessage("رسوم الكشف غير صالحة.");
        });
    }

    private static bool IsDoctor(CreateUserDto dto)
    {
        return string.Equals(
            dto.Role,
            nameof(UserRole.Doctor),
            StringComparison.OrdinalIgnoreCase);
    }

    private static bool BeValidRole(string role)
    {
        return Enum.GetNames<UserRole>()
            .Contains(
                role,
                StringComparer.OrdinalIgnoreCase);
    }
}
