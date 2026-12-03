using System;
using System.Collections.Generic;
using System.Text;
namespace DCMS.Application.DTOs.Auth;

public sealed class ChangePasswordRequestDto
{
    public string CurrentPassword { get; init; }
        = string.Empty;

    public string NewPassword { get; init; }
        = string.Empty;
}
