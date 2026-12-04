using DCMS.Application.DTOs.Appointments;
using FluentValidation.Results;

namespace DCMS.Application.Validators.Appointments;

public static class AppointmentBookingTimeErrors
{
    public const string Code = "AppointmentStartInPast";

    public static ValidationFailure PastDate() =>
        new(nameof(AppointmentUpsertDto.Date), "لا يمكن حجز موعد بتاريخ سابق.") { ErrorCode = Code };

    public static ValidationFailure ElapsedStart() =>
        new(nameof(AppointmentUpsertDto.StartTime), "لا يمكن حجز موعد بعد مرور وقت بدايته.") { ErrorCode = Code };
}
