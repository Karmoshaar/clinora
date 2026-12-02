using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Domain.Entities;

namespace DCMS.Application.Interfaces.Repositories;

public interface IAppointmentRepository
    : IRepository<Appointment>
{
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
