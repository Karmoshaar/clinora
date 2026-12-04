namespace DCMS.Application.DTOs.Users;

public sealed class CreateUserDto
{
    public string FullNameAr { get; init; } = string.Empty;

    public string FullNameEn { get; init; } = string.Empty;

    public string Email { get; init; } = string.Empty;

    public string Password { get; init; } = string.Empty;

    public string Role { get; init; } = string.Empty;

    // Doctor profile fields

    public int? SpecialtyId { get; init; }

    public string? LicenseNumber { get; init; }

    public string? Phone { get; init; }

    public decimal? ConsultationFee { get; init; }
}