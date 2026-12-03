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
            .WithMessage("Refresh token is required.")
            .MaximumLength(512)
            .WithMessage("Refresh token is too long.");
    }
}