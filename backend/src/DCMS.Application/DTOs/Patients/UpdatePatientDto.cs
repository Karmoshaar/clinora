using System.Text.Json.Serialization;

namespace DCMS.Application.DTOs.Patients;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed class UpdatePatientDto
{
    private int[]? _conditionIds;

    public string FullName { get; init; } = string.Empty;

    public string? NationalId { get; init; }

    public string Phone { get; init; } = string.Empty;

    public DateOnly DateOfBirth { get; init; }

    public string Gender { get; init; } = string.Empty;

    public string? Address { get; init; }

    public int[]? ConditionIds
    {
        get => _conditionIds;

        init
        {
            _conditionIds = value;
            HasConditionIds = true;
        }
    }

    internal bool HasConditionIds { get; private set; }
}
