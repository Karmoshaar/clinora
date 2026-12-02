using DCMS.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace DCMS.Infrastructure.Persistence.Seed;

internal static class SpecialtySeeder
{
    public static async Task SeedAsync(
        ApplicationDbContext context,
        CancellationToken cancellationToken = default)
    {
        var specialties = new List<Specialty>
        {
            new()
            {
                NameAr = "طب الأسنان العام",
                NameEn = "General Dentistry"
            },
            new()
            {
                NameAr = "تقويم الأسنان",
                NameEn = "Orthodontics"
            },
            new()
            {
                NameAr = "جراحة الفم والفكين",
                NameEn = "Oral and Maxillofacial Surgery"
            },
            new()
            {
                NameAr = "علاج جذور الأسنان",
                NameEn = "Endodontics"
            },
            new()
            {
                NameAr = "طب أسنان الأطفال",
                NameEn = "Pediatric Dentistry"
            },
            new()
            {
                NameAr = "أمراض اللثة",
                NameEn = "Periodontics"
            },
            new()
            {
                NameAr = "التعويضات السنية",
                NameEn = "Prosthodontics"
            }
        };

        foreach (var specialty in specialties)
        {
            var exists = await context.Specialties
                .AnyAsync(
                    s => s.NameEn == specialty.NameEn
                      || s.NameAr == specialty.NameAr,
                    cancellationToken);

            if (!exists)
            {
                context.Specialties.Add(specialty);
            }
        }

        await context.SaveChangesAsync(cancellationToken);
    }
}