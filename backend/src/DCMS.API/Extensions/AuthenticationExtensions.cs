
using DCMS.API.Authorization;
using DCMS.Domain.Enums;
using DCMS.Infrastructure.Settings;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace DCMS.API.Extensions;

public static class AuthenticationExtensions
{
    public static IServiceCollection AddJwtAuthentication(
        this IServiceCollection services)
    {
        services.AddAuthentication(
            JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer();

        services.AddOptions<JwtBearerOptions>(
            JwtBearerDefaults.AuthenticationScheme)
            .Configure<IOptions<JwtSettings>>(
                (options, jwtOptions) =>
                {
                    var settings = jwtOptions.Value;

                    var keyBytes = Convert.FromBase64String(
                        settings.SecretKey);

                    options.MapInboundClaims = false;
                    options.IncludeErrorDetails = false;

                    options.TokenValidationParameters =
                        new TokenValidationParameters
                        {
                            ValidateIssuer = true,
                            ValidIssuer = settings.Issuer,

                            ValidateAudience = true,
                            ValidAudience = settings.Audience,

                            ValidateLifetime = true,
                            RequireExpirationTime = true,

                            ValidateIssuerSigningKey = true,
                            RequireSignedTokens = true,

                            IssuerSigningKey =
                                new SymmetricSecurityKey(keyBytes),

                            ValidAlgorithms = new[]
                            {
                                SecurityAlgorithms.HmacSha256
                            },

                            ClockSkew = TimeSpan.Zero,

                            NameClaimType = "sub",
                            RoleClaimType = "role"
                        };
                });

        // Authorization Policies

        services.AddAuthorization(options =>
        {
            options.AddPolicy(
                AuthorizationPolicies.AdminOnly,
                policy => policy
                    .RequireAuthenticatedUser()
                    .RequireRole(
                        nameof(UserRole.Admin)));

            options.AddPolicy(
                AuthorizationPolicies.PatientRead,
                policy => policy
                    .RequireAuthenticatedUser()
                    .RequireRole(
                        nameof(UserRole.Admin),
                        nameof(UserRole.Receptionist),
                        nameof(UserRole.Doctor)));

            options.AddPolicy(
                AuthorizationPolicies.PatientWrite,
                policy => policy
                    .RequireAuthenticatedUser()
                    .RequireRole(
                        nameof(UserRole.Admin),
                        nameof(UserRole.Receptionist)));
        });

        return services;
    }
}
