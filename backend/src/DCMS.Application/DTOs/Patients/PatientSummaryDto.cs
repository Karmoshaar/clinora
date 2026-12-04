namespace DCMS.Application.DTOs.Patients;

public sealed class PatientSummaryDto
{
    public int PatientId { get; init; }

    public string FullName { get; init; } = string.Empty;

    public string Phone { get; init; } = string.Empty;

    public DateOnly DateOfBirth { get; init; }

    public string Gender { get; init; } = string.Empty;

    public string? NationalId { get; init; }

    public string? Address { get; init; }

    public IReadOnlyList<int> Conditions { get; init; }
        = Array.Empty<int>();

    public DateOnly? LastVisitDate { get; init; }
}
