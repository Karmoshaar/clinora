using System.Text.Json.Serialization;
using DCMS.Domain.Enums;

namespace DCMS.Application.DTOs.Appointments;

public sealed class AppointmentDto
{
    public int Id { get; init; }
    public int PatientId { get; init; }
    public string PatientName { get; init; } = string.Empty;
    public int DoctorId { get; init; }
    public string DoctorName { get; init; } = string.Empty;
    public DateOnly Date { get; init; }

    [JsonConverter(typeof(AppointmentTimeJsonConverter))]
    public TimeOnly StartTime { get; init; }

    [JsonConverter(typeof(AppointmentTimeJsonConverter))]
    public TimeOnly EndTime { get; init; }

    public string? Note { get; init; }

    [JsonConverter(typeof(JsonStringEnumConverter<AppointmentStatus>))]
    public AppointmentStatus Status { get; init; }
}
