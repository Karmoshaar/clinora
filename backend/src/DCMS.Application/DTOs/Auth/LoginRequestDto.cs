using System;
using System.Collections.Generic;
using System.Text;

namespace DCMS.Application.DTOs.Auth;

public sealed class LoginRequestDto
{
    public string Email { get; init; } = string.Empty;

    public string Password { get; init; } = string.Empty;
}