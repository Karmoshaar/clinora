using Microsoft.Extensions.Configuration;

namespace DCMS.Infrastructure.Persistence.Seed;

internal static class DatabaseSeeder
{
    public static async Task SeedAsync(
        ApplicationDbContext context,
        IConfiguration configuration,
        CancellationToken cancellationToken = default)
    {
        await SpecialtySeeder.SeedAsync(
            context,
            cancellationToken);

        await MedicalConditionSeeder.SeedAsync(
            context,
            cancellationToken);

        await ServiceSeeder.SeedAsync(
            context,
            cancellationToken);

        await AdminSeeder.SeedAsync(
            context,
            configuration,
            cancellationToken);

        // Optional demo data

        await DemoDataSeeder.SeedAsync(
            context,
            configuration,
            cancellationToken);
    }
}