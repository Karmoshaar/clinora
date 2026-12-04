using System.Globalization;
using DCMS.Application.DTOs.Appointments;
using FluentValidation;

namespace DCMS.Application.Validators.Appointments;

public sealed class AppointmentUpsertDtoValidator : AbstractValidator<AppointmentUpsertDto>
{
    private static readonly TimeZoneInfo ClinicTimeZone = TimeZoneInfo.FindSystemTimeZoneById("Asia/Riyadh");

    public AppointmentUpsertDtoValidator(TimeProvider clock)
    {
        RuleFor(x => x.PatientId).GreaterThan(0).WithMessage("معرّف المريض يجب أن يكون أكبر من صفر.");
        RuleFor(x => x.DoctorId).GreaterThan(0).WithMessage("معرّف الطبيب يجب أن يكون أكبر من صفر.");
        RuleFor(x => x.Date).NotNull().WithMessage("تاريخ الموعد مطلوب.");

        RuleFor(x => x.StartTime)
            .Must(value => TryReadTime(value, out _))
            .WithMessage("وقت بداية الموعد مطلوب بالصيغة HH:mm.");

        RuleFor(x => x.EndTime)
            .Cascade(CascadeMode.Stop)
            .Must(value => TryReadTime(value, out _))
            .WithMessage("وقت نهاية الموعد مطلوب بالصيغة HH:mm.")
            .Must((request, end) => !TryReadTime(request.StartTime, out var start) ||
                (TryReadTime(end, out var finish) && finish > start))
            .WithMessage("وقت نهاية الموعد يجب أن يكون بعد وقت البداية.");

        RuleFor(x => x.Note).MaximumLength(500).WithMessage("ملاحظة الموعد يجب ألا تتجاوز 500 حرف.");

        RuleFor(x => x).Custom((request, context) =>
        {
            if (request.Date is not { } date)
            {
                return;
            }

            var now = TimeZoneInfo.ConvertTime(clock.GetUtcNow(), ClinicTimeZone).DateTime;
            var today = DateOnly.FromDateTime(now);

            if (date < today)
            {
                context.AddFailure(AppointmentBookingTimeErrors.PastDate());
            }
            else if (date == today && TryReadTime(request.StartTime, out var start) && start < TimeOnly.FromDateTime(now))
            {
                context.AddFailure(AppointmentBookingTimeErrors.ElapsedStart());
            }
        });
    }

    private static bool TryReadTime(string? value, out TimeOnly time)
    {
        return TimeOnly.TryParseExact(value, "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out time);
    }
}
