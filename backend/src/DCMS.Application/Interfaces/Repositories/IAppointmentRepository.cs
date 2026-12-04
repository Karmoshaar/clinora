using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Domain.Entities;
using DCMS.Application.DTOs.Appointments;

namespace DCMS.Application.Interfaces.Repositories;

public interface IAppointmentRepository
    : IRepository<Appointment>
{
    Task<IReadOnlyList<AppointmentDto>> SearchAsync(
        DateOnly from, DateOnly to, int? doctorId, CancellationToken cancellationToken);

    Task<AppointmentDto?> GetDetailsAsync(int id, CancellationToken cancellationToken);

    Task<Appointment?> GetForStatusUpdateAsync(int id, int? doctorId, CancellationToken cancellationToken);

    Task<int> BookAsync(int? id, int patientId, int doctorId, DateOnly date,
        TimeOnly startTime, TimeOnly endTime, string? note, int actorUserId, CancellationToken cancellationToken);

    Task<IReadOnlyList<Appointment>> GetByDoctorAsync(
        int doctorId,
        DateOnly startDate,
        DateOnly endDate,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Appointment>> GetByPatientAsync(
        int patientId,
        CancellationToken cancellationToken = default);

    Task<bool> HasConflictAsync(
        int doctorId,
        DateOnly appointmentDate,
        TimeOnly startTime,
        TimeOnly endTime,
        int? excludedAppointmentId = null,
        CancellationToken cancellationToken = default);
}
