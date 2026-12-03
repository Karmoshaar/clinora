using System;
using System.Collections.Generic;
using System.Text;
namespace DCMS.Application.Common.Models;

public sealed class RefreshTokenResult
{
    public string Token { get; init; } = string.Empty;

    public string TokenHash { get; init; } = string.Empty;

    public DateTime ExpiresAt { get; init; }
}
