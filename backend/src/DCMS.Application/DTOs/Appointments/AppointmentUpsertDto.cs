using System.Text.Json.Serialization;

namespace DCMS.Application.DTOs.Appointments;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed class AppointmentUpsertDto
{
    public int PatientId { get; init; }
    public int DoctorId { get; init; }
    public DateOnly? Date { get; init; }
    public string? StartTime { get; init; }
    public string? EndTime { get; init; }
    public string? Note { get; init; }
}
