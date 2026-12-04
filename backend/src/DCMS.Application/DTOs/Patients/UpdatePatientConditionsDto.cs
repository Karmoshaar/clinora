using System.Text.Json.Serialization;

namespace DCMS.Application.DTOs.Patients;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed class UpdatePatientConditionsDto
{
    public int[]? ConditionIds { get; init; }
}
