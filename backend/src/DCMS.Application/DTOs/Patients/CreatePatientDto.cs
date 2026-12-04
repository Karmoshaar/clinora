using System.Text.Json.Serialization;

namespace DCMS.Application.DTOs.Patients;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed class CreatePatientDto
{
    public string FullName { get; init; } = string.Empty;

    public string? NationalId { get; init; }

    public string Phone { get; init; } = string.Empty;

    public DateOnly DateOfBirth { get; init; }

    public string Gender { get; init; } = string.Empty;

    public string? Address { get; init; }

    public int[]? ConditionIds { get; init; }
        = Array.Empty<int>();
}
