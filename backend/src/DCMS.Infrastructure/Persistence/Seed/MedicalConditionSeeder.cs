using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Domain.Entities;
using DCMS.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace DCMS.Infrastructure.Persistence.Seed;

internal static class MedicalConditionSeeder
{
    public static async Task SeedAsync(
        ApplicationDbContext context,
        CancellationToken cancellationToken = default)
    {
        var conditions = new List<MedicalCondition>
        {
            new()
            {
                NameAr = "داء السكري",
                NameEn = "Diabetes",
                ConditionType = ConditionType.Chronic
            },
            new()
            {
                NameAr = "ارتفاع ضغط الدم",
                NameEn = "Hypertension",
                ConditionType = ConditionType.Chronic
            },
            new()
            {
                NameAr = "أمراض القلب",
                NameEn = "Heart Disease",
                ConditionType = ConditionType.Chronic
            },
            new()
            {
                NameAr = "الربو",
                NameEn = "Asthma",
                ConditionType = ConditionType.Chronic
            },
            new()
            {
                NameAr = "الصرع",
                NameEn = "Epilepsy",
                ConditionType = ConditionType.Chronic
            },
            new()
            {
                NameAr = "اضطرابات النزف",
                NameEn = "Bleeding Disorders",
                ConditionType = ConditionType.Chronic
            },
            new()
            {
                NameAr = "حساسية البنسلين",
                NameEn = "Penicillin Allergy",
                ConditionType = ConditionType.Allergy
            },
            new()
            {
                NameAr = "حساسية اللاتكس",
                NameEn = "Latex Allergy",
                ConditionType = ConditionType.Allergy
            },
            new()
            {
                NameAr = "حساسية المخدر الموضعي",
                NameEn = "Local Anesthetic Allergy",
                ConditionType = ConditionType.Allergy
            },
            new()
            {
                NameAr = "حساسية الأسبرين",
                NameEn = "Aspirin Allergy",
                ConditionType = ConditionType.Allergy
            }
        };

        foreach (var condition in conditions)
        {
            var exists = await context.MedicalConditions
                .AnyAsync(
                    c => c.NameEn == condition.NameEn,
                    cancellationToken);

            if (!exists)
            {
                context.MedicalConditions.Add(condition);
            }
        }

        await context.SaveChangesAsync(cancellationToken);
    }
}
