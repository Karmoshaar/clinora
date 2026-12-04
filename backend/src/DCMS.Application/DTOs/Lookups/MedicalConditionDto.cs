namespace DCMS.Application.DTOs.Lookups;

public sealed class MedicalConditionDto
{
    public int Id { get; init; }

    public string Type { get; init; } = string.Empty;

    public string NameAr { get; init; } = string.Empty;

    public string NameEn { get; init; } = string.Empty;
}