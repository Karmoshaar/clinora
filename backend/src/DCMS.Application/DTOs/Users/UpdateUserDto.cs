using System;
using System.Collections.Generic;
using System.Text;
namespace DCMS.Application.DTOs.Users;

public sealed class UpdateUserDto
{
    public string FullNameAr { get; init; } = string.Empty;

    public string FullNameEn { get; init; } = string.Empty;

    public string Email { get; init; } = string.Empty;

    public string Role { get; init; } = string.Empty;
}