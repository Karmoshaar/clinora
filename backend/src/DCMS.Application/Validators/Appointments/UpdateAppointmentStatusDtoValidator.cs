using DCMS.Application.DTOs.Appointments;
using DCMS.Domain.Enums;
using FluentValidation;

namespace DCMS.Application.Validators.Appointments;

public sealed class UpdateAppointmentStatusDtoValidator : AbstractValidator<UpdateAppointmentStatusDto>
{
    private static readonly string[] StatusNames = Enum.GetNames<AppointmentStatus>();

    public UpdateAppointmentStatusDtoValidator()
    {
        RuleFor(x => x.Status)
            .Must(value => StatusNames.Contains(value, StringComparer.Ordinal))
            .WithMessage("حالة الموعد مطلوبة ويجب أن تكون إحدى الحالات المعتمدة.");
    }
}
