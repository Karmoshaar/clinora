using System;
using System.Collections.Generic;
using System.Text;
namespace DCMS.Application.Common.Models;

public sealed class AccessTokenResult
{
    public string Token { get; init; } = string.Empty;

    public DateTime ExpiresAt { get; init; }
}