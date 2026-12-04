using DCMS.Application.Exceptions;
using FluentValidation;
using DCMS.Application.Validators.Appointments;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace DCMS.API.ExceptionHandlers;

internal sealed class GlobalExceptionHandler
    : IExceptionHandler
{
    private readonly ILogger<GlobalExceptionHandler> _logger;

    public GlobalExceptionHandler(
        ILogger<GlobalExceptionHandler> logger)
    {
        _logger = logger;
    }

    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        var problemDetails = exception switch
        {
            ValidationException validationException =>
                CreateValidationProblem(validationException),

            AuthenticationException =>
                new ProblemDetails
                {
                    Status = StatusCodes.Status401Unauthorized,
                    Title = "فشل المصادقة",
                    Detail = TranslateMessage(exception.Message)
                },

            NotFoundException =>
                new ProblemDetails
                {
                    Status = StatusCodes.Status404NotFound,
                    Title = "العنصر غير موجود",
                    Detail = TranslateMessage(exception.Message)
                },

            ForbiddenException =>
                new ProblemDetails
                {
                    Status = StatusCodes.Status403Forbidden,
                    Title = "الوصول ممنوع",
                    Detail = TranslateMessage(exception.Message)
                },

            ConflictException =>
                new ProblemDetails
                {
                    Status = StatusCodes.Status409Conflict,
                    Title = "تعارض",
                    Detail = TranslateMessage(exception.Message)
                },

            ConcurrencyException =>
                new ProblemDetails
                {
                    Status = StatusCodes.Status409Conflict,
                    Title = "تعارض في العمليات",
                    Detail = "حدث تعارض مع عملية أخرى، يرجى المحاولة مجدداً."
                },

            BadHttpRequestException badRequest =>
                new ProblemDetails
                {
                    Status = badRequest.StatusCode,
                    Title = "طلب غير صالح",
                    Detail = "تعذر معالجة الطلب المرسل."
                },

            _ => new ProblemDetails
            {
                Status = StatusCodes.Status500InternalServerError,
                Title = "خطأ داخلي",
                Detail = "حدث خطأ غير متوقع في الخادم."
            }
        };

        problemDetails.Instance =
            httpContext.Request.Path.Value;

        problemDetails.Extensions["traceId"] =
            httpContext.TraceIdentifier;

        httpContext.Response.StatusCode =
            problemDetails.Status ??
            StatusCodes.Status500InternalServerError;

        if (httpContext.Response.StatusCode >= 500)
        {
            _logger.LogError(
                "Unhandled exception of type {ExceptionType}. " +
                "TraceId: {TraceId}",
                exception.GetType().Name,
                httpContext.TraceIdentifier);
        }

        await httpContext.Response.WriteAsJsonAsync(
            problemDetails,
            problemDetails.GetType(),
            options: null,
            contentType: "application/problem+json",
            cancellationToken: cancellationToken);

        return true;
    }

    // Validation errors

    private static ValidationProblemDetails
        CreateValidationProblem(
            ValidationException exception)
    {
        var errors = exception.Errors
            .GroupBy(error => ApiValidationProblem.ToJsonFieldName(error.PropertyName))
            .ToDictionary(
                group => group.Key,
                group => group
                    .Select(error => error.ErrorMessage)
                    .Distinct()
                    .ToArray());

        var problem = ApiValidationProblem.Create(errors);
        var bookingTimeError = exception.Errors.FirstOrDefault(error => error.ErrorCode == AppointmentBookingTimeErrors.Code);
        if (bookingTimeError is not null)
        {
            problem.Detail = bookingTimeError.ErrorMessage;
        }

        return problem;
    }

    // Arabic error translation

    private static string TranslateMessage(string message)
    {
        return message switch
        {
            // Authentication

            "Invalid email or password." =>
                "البريد الإلكتروني أو كلمة المرور غير صحيحة.",

            "Invalid or expired refresh token." =>
                "رمز تجديد الجلسة غير صالح أو منتهي الصلاحية.",

            "Invalid or inactive account." =>
                "الحساب غير صالح أو غير نشط.",

            "Account is temporarily locked." =>
                "الحساب مقفل مؤقتاً.",

            "Current password is incorrect." =>
                "كلمة المرور الحالية غير صحيحة.",

            // Patients

            "A patient with this national ID already exists." =>
                "يوجد مريض مسجل بهذا الرقم الوطني مسبقاً.",

            // Users

            "A user with this email already exists." =>
                "البريد الإلكتروني مستخدم مسبقاً.",

            "You cannot change your own role." =>
                "لا يمكنك تغيير دور حسابك الشخصي.",

            "You cannot deactivate your own account." =>
                "لا يمكنك تعطيل حسابك الشخصي.",

            "Cannot change the role of a user linked to a doctor profile." =>
                "لا يمكن تغيير دور مستخدم مرتبط بملف طبيب.",

            "The system must have at least one active administrator." =>
                "يجب أن يحتوي النظام على مدير نشط واحد على الأقل.",

            "The administrator account is no longer authorized." =>
                "حساب المدير لم يعد مخولاً بتنفيذ هذه العملية.",

            _ when message.StartsWith("User with ID") =>
                "المستخدم المطلوب غير موجود.",

            // Doctors - NEW

            "The requested specialty was not found." =>
                "التخصص الطبي المطلوب غير موجود.",

            "A doctor with this license number already exists." =>
                "يوجد طبيب مسجل برقم الترخيص نفسه.",

            "Cannot assign the Doctor role without a doctor profile." =>
                "لا يمكن تعيين دور طبيب دون وجود ملف طبيب.",

            // General errors

            "A record with the same unique value already exists." =>
                "يوجد سجل آخر يحمل القيمة نفسها.",

            "The requested patient was not found." =>
                 "المريض المطلوب غير موجود.",

            "The actor cannot book appointments." => "ليس لديك صلاحية حجز المواعيد أو تعديلها.",
            "Appointment not found." => "الموعد المطلوب غير موجود.",
            "Doctor not found." => "الطبيب المطلوب غير موجود.",
            "Only scheduled appointments can be edited." => "يمكن تعديل المواعيد المجدولة فقط.",
            "The doctor is unavailable." => "الطبيب المحدد غير متاح للحجز.",
            "The requested period is outside working hours." => "الفترة المطلوبة خارج دوام الطبيب.",
            "The doctor is on leave." => "الطبيب في إجازة في التاريخ المطلوب.",
            "The doctor has an overlapping appointment." => "يوجد موعد متداخل للطبيب في الفترة المطلوبة.",
            "The patient has an overlapping appointment." => "يوجد موعد متداخل للمريض في الفترة المطلوبة.",
            "Invalid appointment status transition." => "لا يمكن نقل الموعد من حالته الحالية إلى الحالة المطلوبة.",
            "Completing an appointment requires saving its visit and invoice." => "يكتمل الموعد عند حفظ الزيارة والفاتورة.",
            "This doctor account has no doctor profile." => "لا يوجد ملف طبيب مرتبط بهذا الحساب.",
            "Doctors can only start their own appointments." => "يسمح للطبيب ببدء الكشف لمواعيده فقط.",
            "The appointment is outside the doctor's scope." => "يمكنك الوصول إلى مواعيدك فقط.",

            _ => "تعذر تنفيذ العملية المطلوبة."
        };
    }
}
