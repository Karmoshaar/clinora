using System.Text.Json.Serialization;

namespace DCMS.Application.DTOs.Appointments;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed class UpdateAppointmentStatusDto
{
    public string? Status { get; init; }
}
