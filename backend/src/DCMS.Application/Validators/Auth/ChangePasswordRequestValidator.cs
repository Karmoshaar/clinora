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
                "كلمة المرور الحالية مطلوبة.")
            .MaximumLength(128)
            .WithMessage(
                "كلمة المرور الحالية يجب ألا تتجاوز 128 حرفاً.");

        RuleFor(x => x.NewPassword)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage(
                "كلمة المرور الجديدة مطلوبة.")
            .MinimumLength(12)
            .WithMessage(
                "كلمة المرور الجديدة يجب ألا تقل عن 12 حرفاً.")
            .MaximumLength(128)
            .WithMessage(
                "كلمة المرور الجديدة يجب ألا تتجاوز 128 حرفاً.")
            .NotEqual(x => x.CurrentPassword)
            .WithMessage(
                "يجب أن تختلف كلمة المرور الجديدة عن الحالية.");
    }
}
