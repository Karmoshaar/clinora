using System;
using System.Collections.Generic;
using System.Text;

using DCMS.Application.DTOs.Patients;
using FluentValidation;

namespace DCMS.Application.Validators.Patients;

public sealed class CreatePatientDtoValidator
    : AbstractValidator<CreatePatientDto>
{
    public CreatePatientDtoValidator()
    {
        RuleFor(x => x.FullName)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("Full name is required.")
            .MaximumLength(150)
            .WithMessage("Full name must not exceed 150 characters.");

        RuleFor(x => x.NationalId)
            .MaximumLength(30)
            .WithMessage("National ID must not exceed 30 characters.");

        RuleFor(x => x.Phone)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("Phone number is required.")
            .MaximumLength(20)
            .WithMessage("Phone number must not exceed 20 characters.")
            .Matches(@"^\+?[0-9]{7,19}$")
            .WithMessage("Phone number format is invalid.");

        RuleFor(x => x.DateOfBirth)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("Date of birth is required.")
            .Must(date =>
                date <= DateOnly.FromDateTime(DateTime.Today))
            .WithMessage("Date of birth cannot be in the future.");

        RuleFor(x => x.Gender)
            .Cascade(CascadeMode.Stop)
            .NotEmpty()
            .WithMessage("Gender is required.")
            .Must(gender => gender == "M" || gender == "F")
            .WithMessage("Gender must be M or F.");

        RuleFor(x => x.Address)
            .MaximumLength(250)
            .WithMessage("Address must not exceed 250 characters.");
    }
}