using System;
using System.Collections.Generic;
using System.Text;

namespace DCMS.Application.DTOs.Auth;

public sealed class LoginResponseDto
{
    public string AccessToken { get; init; } = string.Empty;

    public string RefreshToken { get; init; } = string.Empty;

    public string TokenType { get; init; } = "Bearer";

    public DateTime AccessTokenExpiresAt { get; init; }

    public DateTime RefreshTokenExpiresAt { get; init; }

    public AuthenticatedUserDto User { get; init; } = new();
}
