using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Application.Interfaces.Repositories;
using DCMS.Domain.Entities;
using DCMS.Domain.Enums;
using DCMS.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace DCMS.Infrastructure.Repositories;

internal sealed class AppointmentRepository
    : Repository<Appointment>, IAppointmentRepository
{
    public AppointmentRepository(
        ApplicationDbContext context)
        : base(context)
    {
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
