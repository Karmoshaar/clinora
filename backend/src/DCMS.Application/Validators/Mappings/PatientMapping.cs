using DCMS.Application.DTOs.Patients;
using DCMS.Domain.Entities;
using DCMS.Domain.Enums;

namespace DCMS.Application.Mappings;

public static class PatientMapping
{
    // CreatePatientDto -> Patient
    public static Patient ToEntity(
        this CreatePatientDto dto)
    {
        return new Patient
        {
            FullName = dto.FullName.Trim(),
            NationalId = NormalizeOptional(dto.NationalId),
            Phone = dto.Phone.Trim(),
            DateOfBirth = dto.DateOfBirth,
            Gender = ToGender(dto.Gender),
            Address = NormalizeOptional(dto.Address)
        };
    }

    // UpdatePatientDto -> Existing Patient
    public static void UpdateEntity(
        this UpdatePatientDto dto,
        Patient patient)
    {
        patient.FullName = dto.FullName.Trim();

        patient.NationalId =
            NormalizeOptional(dto.NationalId);

        patient.Phone = dto.Phone.Trim();

        patient.DateOfBirth = dto.DateOfBirth;

        patient.Gender = ToGender(dto.Gender);

        patient.Address =
            NormalizeOptional(dto.Address);
    }

    // Patient -> PatientDto
    public static PatientDto ToDto(
        this Patient patient)
    {
        return new PatientDto
        {
            PatientId = patient.PatientId,
            FullName = patient.FullName,
            NationalId = patient.NationalId,
            Phone = patient.Phone,
            DateOfBirth = patient.DateOfBirth,
            Gender = ToGenderString(patient.Gender),
            Address = patient.Address
        };
    }

    // Patient -> PatientSummaryDto
    public static PatientSummaryDto ToSummaryDto(
        this Patient patient)
    {
        return new PatientSummaryDto
        {
            PatientId = patient.PatientId,
            FullName = patient.FullName,
            Phone = patient.Phone
        };
    }

    // String -> Enum
    private static Gender ToGender(string value)
    {
        return value switch
        {
            "M" => Gender.Male,
            "F" => Gender.Female,
            _ => throw new ArgumentException(
                "Invalid gender value.")
        };
    }

    // Enum -> String
    private static string ToGenderString(Gender gender)
    {
        return gender switch
        {
            Gender.Male => "M",
            Gender.Female => "F",
            _ => throw new ArgumentOutOfRangeException(
                nameof(gender))
        };
    }

    private static string? NormalizeOptional(string? value)
    {
        return string.IsNullOrWhiteSpace(value)
            ? null
            : value.Trim();
    }
}