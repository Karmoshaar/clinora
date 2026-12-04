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
            .WithMessage("Arabic full name is required.")
            .MaximumLength(150);

        RuleFor(x => x.FullNameEn)
            .NotEmpty()
            .WithMessage("English full name is required.")
            .MaximumLength(150);

        RuleFor(x => x.Email)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("Email is required.")
            .MaximumLength(254)
            .EmailAddress()
            .WithMessage("Invalid email address.");

        RuleFor(x => x.Password)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("Password is required.")
            .MinimumLength(12)
            .WithMessage("Password must contain at least 12 characters.")
            .MaximumLength(128)
            .WithMessage("Password must not exceed 128 characters.");

        RuleFor(x => x.Role)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("Role is required.")
            .Must(BeValidRole)
            .WithMessage("Role must be Admin, Receptionist or Doctor.");
    }

    private static bool BeValidRole(string role)
    {
        return Enum.GetNames<UserRole>()
            .Contains(
                role,
                StringComparer.OrdinalIgnoreCase);
    }
}