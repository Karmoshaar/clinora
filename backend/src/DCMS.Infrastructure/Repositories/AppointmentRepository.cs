using System;
using System.Data;
using System.Linq.Expressions;
using DCMS.Application.DTOs.Appointments;
using DCMS.Application.Exceptions;
using DCMS.Application.Validators.Appointments;
using DCMS.Application.Interfaces.Repositories;
using DCMS.Domain.Entities;
using DCMS.Domain.Enums;
using DCMS.Infrastructure.Persistence;
using FluentValidation;
using FluentValidation.Results;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace DCMS.Infrastructure.Repositories;

internal sealed class AppointmentRepository
    : Repository<Appointment>, IAppointmentRepository
{
    private static readonly Expression<Func<Appointment, AppointmentDto>> ProjectDto = appointment => new AppointmentDto
    {
        Id = appointment.AppointmentId,
        PatientId = appointment.PatientId,
        PatientName = appointment.Patient.FullName,
        DoctorId = appointment.DoctorId,
        DoctorName = appointment.Doctor.User.FullNameAr,
        Date = appointment.AppointmentDate,
        StartTime = appointment.StartTime,
        EndTime = appointment.EndTime,
        Note = appointment.Notes,
        Status = appointment.Status
    };

    public AppointmentRepository(
        ApplicationDbContext context)
        : base(context)
    {
    }

    public async Task<IReadOnlyList<AppointmentDto>> SearchAsync(
        DateOnly from, DateOnly to, int? doctorId, CancellationToken cancellationToken)
    {
        var query = _dbSet.AsNoTracking()
            .Where(appointment => appointment.AppointmentDate >= from && appointment.AppointmentDate <= to);

        if (doctorId.HasValue)
        {
            query = query.Where(appointment => appointment.DoctorId == doctorId.Value);
        }

        return await query
            .OrderBy(appointment => appointment.AppointmentDate)
            .ThenBy(appointment => appointment.StartTime)
            .ThenBy(appointment => appointment.AppointmentId)
            .Select(ProjectDto)
            .ToListAsync(cancellationToken);
    }

    public Task<AppointmentDto?> GetDetailsAsync(int id, CancellationToken cancellationToken)
    {
        return _dbSet.AsNoTracking()
            .Where(appointment => appointment.AppointmentId == id)
            .Select(ProjectDto)
            .SingleOrDefaultAsync(cancellationToken);
    }

    public Task<Appointment?> GetForStatusUpdateAsync(int id, int? doctorId, CancellationToken cancellationToken)
    {
        if (_context.Database.CurrentTransaction is null)
        {
            throw new InvalidOperationException("Locking an appointment requires an active transaction.");
        }

        return _dbSet
            .FromSql($"SELECT * FROM dbo.Appointments WITH (UPDLOCK, HOLDLOCK) WHERE AppointmentId = {id}")
            .Where(appointment => !doctorId.HasValue || appointment.DoctorId == doctorId.Value)
            .SingleOrDefaultAsync(cancellationToken);
    }

    public async Task<int> BookAsync(
        int? id, int patientId, int doctorId, DateOnly date, TimeOnly startTime, TimeOnly endTime,
        string? note, int actorUserId, CancellationToken cancellationToken)
    {
        if (_context.Database.CurrentTransaction is not null)
        {
            throw new InvalidOperationException("The appointment booking procedure owns its transaction.");
        }

        await _context.Database.OpenConnectionAsync(cancellationToken);
        try
        {
            await using var command = _context.Database.GetDbConnection().CreateCommand();
            command.CommandText = "dbo.sp_BookAppointment";
            command.CommandType = CommandType.StoredProcedure;
            command.Parameters.Add(new SqlParameter("@AppointmentId", SqlDbType.Int) { Value = (object?)id ?? DBNull.Value });
            command.Parameters.Add(new SqlParameter("@PatientId", SqlDbType.Int) { Value = patientId });
            command.Parameters.Add(new SqlParameter("@DoctorId", SqlDbType.Int) { Value = doctorId });
            command.Parameters.Add(new SqlParameter("@AppointmentDate", SqlDbType.Date) { Value = date.ToDateTime(TimeOnly.MinValue) });
            command.Parameters.Add(new SqlParameter("@StartTime", SqlDbType.Time) { Scale = 0, Value = startTime.ToTimeSpan() });
            command.Parameters.Add(new SqlParameter("@EndTime", SqlDbType.Time) { Scale = 0, Value = endTime.ToTimeSpan() });
            command.Parameters.Add(new SqlParameter("@Notes", SqlDbType.NVarChar, -1) { Value = (object?)note ?? DBNull.Value });
            command.Parameters.Add(new SqlParameter("@ActorUserId", SqlDbType.Int) { Value = actorUserId });
            var result = new SqlParameter("@ResultAppointmentId", SqlDbType.Int) { Direction = ParameterDirection.Output };
            command.Parameters.Add(result);

            await command.ExecuteNonQueryAsync(cancellationToken);
            return result.Value is int appointmentId
                ? appointmentId
                : throw new InvalidOperationException("The booking procedure returned no appointment ID.");
        }
        catch (SqlException exception) when (exception.Number is 1205 or 1222 or >= 51001 and <= 51014)
        {
            throw MapBookingError(exception.Number, exception.State);
        }
        finally
        {
            await _context.Database.CloseConnectionAsync();
        }
    }

    private static Exception MapBookingError(int number, byte state)
    {
        return number switch
        {
            51001 => new ValidationException([new ValidationFailure("body", "بيانات الموعد غير صالحة.")]),
            51002 => new ForbiddenException("The actor cannot book appointments."),
            51003 => new NotFoundException("Appointment not found."),
            51004 => new ConflictException("Only scheduled appointments can be edited."),
            51005 => new NotFoundException("The requested patient was not found."),
            51006 => new NotFoundException("Doctor not found."),
            51007 => new ConflictException("The doctor is unavailable."),
            51008 => new ConflictException("The requested period is outside working hours."),
            51009 => new ValidationException([
                new ValidationFailure("startTime", "يجب أن يتوافق وقت بداية الموعد ونهايته مع فترات دوام الطبيب.")
            ]),
            51010 => new ConflictException("The doctor is on leave."),
            51011 => new ConflictException("The doctor has an overlapping appointment."),
            51012 => new ConflictException("The patient has an overlapping appointment."),
            51013 => new ValidationException([
                state == 2 ? AppointmentBookingTimeErrors.ElapsedStart() : AppointmentBookingTimeErrors.PastDate()
            ]),
            _ => new ConcurrencyException("A concurrent operation caused a conflict. Please retry.")
        };
    }

    public async Task<IReadOnlyList<Appointment>> GetByDoctorAsync(
        int doctorId,
        DateOnly startDate,
        DateOnly endDate,
        CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .AsNoTracking()
            .Where(a =>
                a.DoctorId == doctorId &&
                a.AppointmentDate >= startDate &&
                a.AppointmentDate <= endDate)
            .OrderBy(a => a.AppointmentDate)
            .ThenBy(a => a.StartTime)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<Appointment>> GetByPatientAsync(
        int patientId,
        CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .AsNoTracking()
            .Where(a => a.PatientId == patientId)
            .OrderByDescending(a => a.AppointmentDate)
            .ThenByDescending(a => a.StartTime)
            .ToListAsync(cancellationToken);
    }

    public async Task<bool> HasConflictAsync(
        int doctorId,
        DateOnly appointmentDate,
        TimeOnly startTime,
        TimeOnly endTime,
        int? excludedAppointmentId = null,
        CancellationToken cancellationToken = default)
    {
        return await _dbSet.AnyAsync(
            a =>
                a.DoctorId == doctorId &&
                a.AppointmentDate == appointmentDate &&

                a.Status != AppointmentStatus.Cancelled &&
                a.Status != AppointmentStatus.NoShow &&

                a.StartTime < endTime &&
                a.EndTime > startTime &&

                (!excludedAppointmentId.HasValue ||
                 a.AppointmentId != excludedAppointmentId.Value),

            cancellationToken);
    }
}
