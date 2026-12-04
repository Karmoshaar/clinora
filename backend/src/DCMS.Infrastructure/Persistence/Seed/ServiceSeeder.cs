using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace DCMS.Infrastructure.Persistence.Seed;

internal static class ServiceSeeder
{
    public static async Task SeedAsync(
        ApplicationDbContext context,
        CancellationToken cancellationToken = default)
    {
        var existingCodes = (await context.Services
                .Select(service => service.Code)
                .ToListAsync(cancellationToken))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        context.Services.AddRange(
            CreateBaseServices().Where(service => !existingCodes.Contains(service.Code)));

        await context.SaveChangesAsync(cancellationToken);
    }

    internal static Service[] CreateBaseServices()
    {
        return new[]
        {
            CreateService(
                "SRV001", "الفحص العام",
                "Dental Examination", "Diagnostic", 15),

            CreateService(
                "SRV002", "تصوير الأسنان",
                "Dental X-Ray", "Diagnostic", 15),

            CreateService(
                "SRV003", "تنظيف الأسنان",
                "Dental Cleaning", "Preventive", 30),

            CreateService(
                "SRV004", "تطبيق الفلورايد",
                "Fluoride Treatment", "Preventive", 20),

            CreateService(
                "SRV005", "حشوة تجميلية",
                "Composite Filling", "Restorative", 30),

            CreateService(
                "SRV006", "حشوة مؤقتة",
                "Temporary Filling", "Restorative", 20),

            CreateService(
                "SRV007", "علاج العصب",
                "Root Canal Treatment", "Endodontics", 60),

            CreateService(
                "SRV008", "قلع الأسنان",
                "Tooth Extraction", "Surgery", 30),

            CreateService(
                "SRV009", "القلع الجراحي",
                "Surgical Extraction", "Surgery", 60),

            CreateService(
                "SRV010", "تركيب تاج سني",
                "Dental Crown", "Prosthodontics", 45),

            CreateService(
                "SRV011", "تركيب تقويم الأسنان",
                "Orthodontic Braces", "Orthodontics", 60),

            CreateService(
                "SRV012", "تبييض الأسنان",
                "Teeth Whitening", "Cosmetic", 60)
        };
    }

    private static Service CreateService(
        string code,
        string nameAr,
        string nameEn,
        string category,
        short durationMinutes)
    {
        return new Service
        {
            Code = code,
            NameAr = nameAr,
            NameEn = nameEn,
            Category = category,
            DefaultPrice = 0m,
            DurationMinutes = durationMinutes,
            IsActive = false
        };
    }
}
