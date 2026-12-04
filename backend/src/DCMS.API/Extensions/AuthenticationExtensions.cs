using DCMS.API.Authorization;
using DCMS.Application.Interfaces.Repositories;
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

                    // Validate current account state
                    options.Events = new JwtBearerEvents
                    {
                        OnTokenValidated =
                            ValidateUserAccountAsync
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

            options.AddPolicy(
                AuthorizationPolicies.AppointmentRead,
                policy => policy.RequireAuthenticatedUser().RequireRole(
                    nameof(UserRole.Admin), nameof(UserRole.Receptionist), nameof(UserRole.Doctor)));

            options.AddPolicy(
                AuthorizationPolicies.AppointmentWrite,
                policy => policy.RequireAuthenticatedUser().RequireRole(
                    nameof(UserRole.Admin), nameof(UserRole.Receptionist)));
        });

        return services;
    }

    private static async Task ValidateUserAccountAsync(
        TokenValidatedContext context)
    {
        var principal = context.Principal;

        if (principal is null)
        {
            context.Fail("Invalid authentication principal.");
            return;
        }

        // Extract user ID
        var userIdClaim =
            principal.FindFirst("sub")?.Value;

        if (!int.TryParse(userIdClaim, out var userId) ||
            userId <= 0)
        {
            context.Fail("Invalid user identifier.");
            return;
        }

        // Extract role
        var roleClaim =
            principal.FindFirst("role")?.Value;

        if (string.IsNullOrWhiteSpace(roleClaim) ||
            !Enum.TryParse<UserRole>(
                roleClaim,
                ignoreCase: false,
                out var role) ||
            !Enum.IsDefined(role) ||
            roleClaim != role.ToString())
        {
            context.Fail("Invalid user role.");
            return;
        }

        // Resolve scoped repository
        var userRepository =
            context.HttpContext.RequestServices
                .GetRequiredService<IUserRepository>();

        var cancellationToken =
            context.HttpContext.RequestAborted;

        var now = DateTime.UtcNow;

        // Validate current account state in the database
        var isValidAccount =
            await userRepository.AnyAsync(
                user =>
                    user.UserId == userId &&
                    user.IsActive &&
                    user.Role == role &&
                    (
                        user.LockoutEndAt == null ||
                        user.LockoutEndAt <= now
                    ),
                cancellationToken);

        if (!isValidAccount)
        {
            context.Fail(
                "The account is no longer authorized.");
        }
    }
}
