using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Application.DTOs.Auth;
using FluentValidation;

namespace DCMS.Application.Validators.Auth;

public sealed class ChangePasswordRequestValidator
    : AbstractValidator<ChangePasswordRequestDto>
{
    public ChangePasswordRequestValidator()
    {
        RuleFor(x => x.CurrentPassword)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage(
                "Current password is required.")
            .MaximumLength(128)
            .WithMessage(
                "Current password must not exceed 128 characters.");

        RuleFor(x => x.NewPassword)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage(
                "New password is required.")
            .MinimumLength(12)
            .WithMessage(
                "New password must contain at least 12 characters.")
            .MaximumLength(128)
            .WithMessage(
                "New password must not exceed 128 characters.")
            .NotEqual(x => x.CurrentPassword)
            .WithMessage(
                "New password must be different from current password.");
    }
}
