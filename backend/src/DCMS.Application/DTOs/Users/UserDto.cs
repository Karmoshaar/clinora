namespace DCMS.Application.DTOs.Users;

public sealed class UserDto
{
    public int UserId { get; init; }

    public string FullNameAr { get; init; } = string.Empty;

    public string FullNameEn { get; init; } = string.Empty;

    public string Email { get; init; } = string.Empty;

    public string Role { get; init; } = string.Empty;

    public bool IsActive { get; init; }

    public bool IsLockedOut { get; init; }

    public DateTime? LockoutEndAt { get; init; }
}