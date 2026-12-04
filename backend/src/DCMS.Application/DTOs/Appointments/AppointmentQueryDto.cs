namespace DCMS.Application.DTOs.Appointments;

public sealed class AppointmentQueryDto
{
    public string? From { get; init; }
    public string? To { get; init; }
    public int? DoctorId { get; init; }
}
