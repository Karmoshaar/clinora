using System;
using System.Collections.Generic;
using System.Text;
namespace DCMS.Infrastructure.Settings;

public sealed class JwtSettings
{
    public const string SectionName = "JwtSettings";
    public const int RequiredAccessTokenMinutes = 60;

    public string SecretKey { get; init; } = string.Empty;

    public string Issuer { get; init; } = string.Empty;

    public string Audience { get; init; } = string.Empty;

    public int AccessTokenExpirationMinutes { get; init; } = RequiredAccessTokenMinutes;

    public int RefreshTokenExpirationDays { get; init; } = 7;
}
