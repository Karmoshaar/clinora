using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Application.DTOs.Auth;
using FluentValidation;

namespace DCMS.Application.Validators.Auth;

public sealed class RefreshTokenRequestDtoValidator
    : AbstractValidator<RefreshTokenRequestDto>
{
    public RefreshTokenRequestDtoValidator()
    {
        RuleFor(x => x.RefreshToken)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("رمز تجديد الجلسة مطلوب.")
            .MaximumLength(512)
            .WithMessage("رمز تجديد الجلسة يجب ألا يتجاوز 512 حرفاً.");
    }
}
