using System;
using System.Collections.Generic;
using System.Text;

namespace DCMS.Application.DTOs.Auth;

public sealed class RefreshTokenRequestDto
{
    public string RefreshToken { get; init; } = string.Empty;
}