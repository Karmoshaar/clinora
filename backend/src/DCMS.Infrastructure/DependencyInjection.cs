using DCMS.Infrastructure.Persistence;
using DCMS.Infrastructure.Persistence.Seed;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using DCMS.Application.Interfaces.Repositories;
using DCMS.Infrastructure.Repositories;
namespace DCMS.Infrastructure;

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

        return services;
    }
}