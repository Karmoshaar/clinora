using System;
using System.Collections.Generic;
using System.Text;

using DCMS.Application.DTOs.Auth;
using FluentValidation;

namespace DCMS.Application.Validators.Auth;

public sealed class LoginRequestDtoValidator
    : AbstractValidator<LoginRequestDto>
{
    public LoginRequestDtoValidator()
    {
        RuleFor(x => x.Email)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("البريد الإلكتروني مطلوب.")
            .MaximumLength(254)
            .WithMessage("البريد الإلكتروني يجب ألا يتجاوز 254 حرفاً.")
            .EmailAddress()
            .WithMessage("صيغة البريد الإلكتروني غير صحيحة.");

        RuleFor(x => x.Password)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("كلمة المرور مطلوبة.")
            .MaximumLength(128)
            .WithMessage("كلمة المرور يجب ألا تتجاوز 128 حرفاً.");
    }
}
