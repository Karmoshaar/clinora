using System.Globalization;
using DCMS.Application.DTOs.Appointments;
using FluentValidation;

namespace DCMS.Application.Validators.Appointments;

public sealed class AppointmentQueryDtoValidator : AbstractValidator<AppointmentQueryDto>
{
    public AppointmentQueryDtoValidator()
    {
        RuleFor(x => x.From)
            .Must(value => TryReadDate(value, out _))
            .WithMessage("تاريخ بداية النطاق مطلوب بالصيغة yyyy-MM-dd.");

        RuleFor(x => x.To)
            .Cascade(CascadeMode.Stop)
            .Must(value => TryReadDate(value, out _))
            .WithMessage("تاريخ نهاية النطاق مطلوب بالصيغة yyyy-MM-dd.")
            .Must((request, to) => !TryReadDate(request.From, out var start) ||
                (TryReadDate(to, out var end) && end >= start))
            .WithMessage("تاريخ نهاية النطاق يجب أن يكون في تاريخ البداية أو بعده.");

        RuleFor(x => x.DoctorId).GreaterThan(0).WithMessage("معرّف الطبيب يجب أن يكون أكبر من صفر.");
    }

    private static bool TryReadDate(string? value, out DateOnly date)
    {
        return DateOnly.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out date);
    }
}
