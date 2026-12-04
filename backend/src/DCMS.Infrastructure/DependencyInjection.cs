using DCMS.Infrastructure.Persistence;
using DCMS.Infrastructure.Persistence.Seed;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using DCMS.Application.Interfaces.Repositories;
using DCMS.Infrastructure.Repositories;
using DCMS.Application.Interfaces.Services;
using DCMS.Infrastructure.Services.Auth;
using DCMS.Domain.Entities;
using Microsoft.AspNetCore.Identity;
namespace DCMS.Infrastructure;

using DCMS.Application.Interfaces.Services;
using DCMS.Infrastructure.Services.Auth;
using DCMS.Infrastructure.Settings;
public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var connectionString =
            configuration.GetConnectionString("DefaultConnection");

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException(
                "Connection string 'DefaultConnection' is missing or empty.");
        }

        services.AddDbContext<ApplicationDbContext>(options =>
        {
            options.UseSqlServer(connectionString);

            options.UseSeeding((context, _) =>
            {
                DatabaseSeeder.SeedAsync(
                    (ApplicationDbContext)context,
                    configuration)
                    .GetAwaiter()
                    .GetResult();
            });

            options.UseAsyncSeeding(
                async (context, _, cancellationToken) =>
                {
                    await DatabaseSeeder.SeedAsync(
                        (ApplicationDbContext)context,
                        configuration,
                        cancellationToken);
                });
        });
        // Generic Repository
        services.AddScoped(
            typeof(IRepository<>),
            typeof(Repository<>));

        // Unit of Work
        services.AddScoped<IUnitOfWork, UnitOfWork>();

        // Specific Repositories
        services.AddScoped<IPatientRepository, PatientRepository>();

        services.AddScoped<IDoctorRepository, DoctorRepository>();

        services.AddScoped<IAppointmentRepository, AppointmentRepository>();
        services.AddScoped<IUserRepository, UserRepository>();
        // Refresh Token Repository
        services.AddScoped<
            IRefreshTokenRepository,
            RefreshTokenRepository>();

        // Password Hasher
        services.AddScoped<
            IPasswordHasher<User>,
            PasswordHasher<User>>();

        // Password Hashing Service
        services.AddScoped<
            IPasswordHashingService,
            PasswordHashingService>();
        // JWT Options
        services.AddOptions<JwtSettings>()
            .Bind(configuration.GetSection(
                JwtSettings.SectionName))

            .Validate(
                settings =>
                    !string.IsNullOrWhiteSpace(settings.Issuer),
                "JWT Issuer is required.")

            .Validate(
                settings =>
                    !string.IsNullOrWhiteSpace(settings.Audience),
                "JWT Audience is required.")

            .Validate(
                settings =>
                    IsValidJwtSecretKey(settings.SecretKey),
                "JWT SecretKey must contain at least 32 bytes encoded in Base64.")

            .Validate(
                settings =>
                    settings.AccessTokenExpirationMinutes
                        == JwtSettings.RequiredAccessTokenMinutes,
                "Access token expiration must be 60 minutes.")

            .Validate(
                settings =>
                    settings.RefreshTokenExpirationDays
                        is >= 1 and <= 30,
                "Refresh token expiration must be between 1 and 30 days.")

            .ValidateOnStart();

        // Token Service
        services.AddScoped<ITokenService,JwtTokenService>();

        services.AddScoped<
           ILookupRepository,
           LookupRepository>();

        return services;
    }
    private static bool IsValidJwtSecretKey(
    string secretKey)
    {
        if (string.IsNullOrWhiteSpace(secretKey))
        {
            return false;
        }

        try
        {
            var keyBytes = Convert.FromBase64String(
                secretKey);

            return keyBytes.Length >= 32;
        }
        catch (FormatException)
        {
            return false;
        }
    }
}
