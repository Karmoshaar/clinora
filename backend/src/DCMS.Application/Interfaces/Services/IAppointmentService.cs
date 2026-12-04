using DCMS.Application.DTOs.Appointments;
using DCMS.Domain.Enums;

namespace DCMS.Application.Interfaces.Services;

public interface IAppointmentService
{
    Task<IReadOnlyList<AppointmentDto>> SearchAsync(
        AppointmentQueryDto query, int userId, UserRole role, CancellationToken cancellationToken);

    Task<AppointmentDto> BookAsync(
        int? id, AppointmentUpsertDto request, int userId, CancellationToken cancellationToken);

    Task<AppointmentDto> UpdateStatusAsync(
        int id, UpdateAppointmentStatusDto request, int userId, UserRole role, CancellationToken cancellationToken);
}
