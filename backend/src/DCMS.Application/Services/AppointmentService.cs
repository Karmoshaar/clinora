using System.Globalization;
using DCMS.Application.DTOs.Appointments;
using DCMS.Application.Exceptions;
using DCMS.Application.Interfaces.Repositories;
using DCMS.Application.Interfaces.Services;
using DCMS.Domain.Entities;
using DCMS.Domain.Enums;
using FluentValidation;

namespace DCMS.Application.Services;

internal sealed class AppointmentService(
    IAppointmentRepository appointments,
    IDoctorRepository doctors,
    IUnitOfWork unitOfWork,
    IValidator<AppointmentQueryDto> queryValidator,
    IValidator<AppointmentUpsertDto> bookingValidator,
    IValidator<UpdateAppointmentStatusDto> statusValidator) : IAppointmentService
{
    public async Task<IReadOnlyList<AppointmentDto>> SearchAsync(
        AppointmentQueryDto query, int userId, UserRole role, CancellationToken cancellationToken)
    {
        await queryValidator.ValidateAndThrowAsync(query, cancellationToken);

        var doctorId = await GetDoctorScopeAsync(userId, role, cancellationToken);
        if (doctorId.HasValue && query.DoctorId.HasValue && doctorId.Value != query.DoctorId.Value)
        {
            throw new ForbiddenException("The appointment is outside the doctor's scope.");
        }

        var from = DateOnly.ParseExact(query.From!, "yyyy-MM-dd", CultureInfo.InvariantCulture);
        var to = DateOnly.ParseExact(query.To!, "yyyy-MM-dd", CultureInfo.InvariantCulture);
        return await appointments.SearchAsync(from, to, doctorId ?? query.DoctorId, cancellationToken);
    }

    public async Task<AppointmentDto> BookAsync(
        int? id, AppointmentUpsertDto request, int userId, CancellationToken cancellationToken)
    {
        await bookingValidator.ValidateAndThrowAsync(request, cancellationToken);

        var start = TimeOnly.ParseExact(request.StartTime!, "HH:mm", CultureInfo.InvariantCulture);
        var end = TimeOnly.ParseExact(request.EndTime!, "HH:mm", CultureInfo.InvariantCulture);

        // The stored procedure opens and commits the booking transaction.
        var appointmentId = await appointments.BookAsync(id, request.PatientId, request.DoctorId,
            request.Date!.Value, start, end, request.Note, userId, cancellationToken);
        return await ReadSavedAppointmentAsync(appointmentId, cancellationToken);
    }

    public async Task<AppointmentDto> UpdateStatusAsync(
        int id, UpdateAppointmentStatusDto request, int userId, UserRole role, CancellationToken cancellationToken)
    {
        await statusValidator.ValidateAndThrowAsync(request, cancellationToken);
        var status = Enum.Parse<AppointmentStatus>(request.Status!);

        return await unitOfWork.ExecuteInTransactionAsync(async token =>
        {
            var doctorId = await GetDoctorScopeAsync(userId, role, token);
            if (doctorId.HasValue && status != AppointmentStatus.InProgress)
            {
                throw new ForbiddenException("Doctors can only start their own appointments.");
            }

            var appointment = await appointments.GetForStatusUpdateAsync(id, doctorId, token);
            if (appointment is null)
            {
                if (doctorId.HasValue)
                {
                    throw new ForbiddenException("The appointment is outside the doctor's scope.");
                }

                throw new NotFoundException("Appointment not found.");
            }

            Transition(appointment, status);
            await unitOfWork.SaveChangesAsync(token);
            return await ReadSavedAppointmentAsync(id, token);
        }, cancellationToken);
    }

    private async Task<int?> GetDoctorScopeAsync(int userId, UserRole role, CancellationToken cancellationToken)
    {
        if (role != UserRole.Doctor)
        {
            return null;
        }

        return await doctors.FindIdByUserAsync(userId, cancellationToken)
            ?? throw new ForbiddenException("This doctor account has no doctor profile.");
    }

    private async Task<AppointmentDto> ReadSavedAppointmentAsync(int id, CancellationToken cancellationToken)
    {
        return await appointments.GetDetailsAsync(id, cancellationToken)
            ?? throw new InvalidOperationException("The saved appointment could not be read.");
    }

    private static void Transition(Appointment appointment, AppointmentStatus status)
    {
        if (status == AppointmentStatus.Completed)
        {
            throw new ConflictException("Completing an appointment requires saving its visit and invoice.");
        }

        if (appointment.Status == status || status == AppointmentStatus.Scheduled)
        {
            throw new ConflictException("Invalid appointment status transition.");
        }

        try
        {
            switch (status)
            {
                case AppointmentStatus.CheckedIn:
                    appointment.CheckIn();
                    break;
                case AppointmentStatus.InProgress:
                    appointment.StartVisit();
                    break;
                case AppointmentStatus.Cancelled:
                    appointment.Cancel();
                    break;
                case AppointmentStatus.NoShow:
                    appointment.MarkNoShow();
                    break;
            }
        }
        catch (InvalidOperationException)
        {
            throw new ConflictException("Invalid appointment status transition.");
        }
    }
}
