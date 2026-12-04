using DCMS.Domain.Entities;
using DCMS.Domain.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace DCMS.Infrastructure.Persistence.Seed;

internal static class DemoDataSeeder
{
    public static async Task SeedAsync(
        ApplicationDbContext context,
        IConfiguration configuration,
        CancellationToken cancellationToken = default)
    {
        if (!configuration.GetValue<bool>("DemoData:Enabled"))
        {
            return;
        }

        // Prevent accidental seeding in production
        var databaseName =
            context.Database.GetDbConnection().Database;

        if (databaseName != "DCMS_TEST_DB" &&
            databaseName != "DCMS_DEMO_DB")
        {
            throw new InvalidOperationException(
                "Demo data is allowed only in DCMS_TEST_DB or DCMS_DEMO_DB.");
        }

        var password = configuration["DemoData:Password"];

        if (string.IsNullOrWhiteSpace(password) ||
            password.Length < 12 ||
            password.Length > 128)
        {
            throw new InvalidOperationException(
                "DemoData:Password must contain between 12 and 128 characters.");
        }

        await SeedReceptionistsAsync(
            context, password, cancellationToken);

        await SeedDoctorsAsync(
            context, password, cancellationToken);

        await SeedServicesAsync(
            context, cancellationToken);

        await SeedPatientsAsync(
            context, cancellationToken);
    }

    // ==================================================
    // RECEPTIONISTS
    // ==================================================

    private static async Task SeedReceptionistsAsync(
        ApplicationDbContext context,
        string password,
        CancellationToken cancellationToken)
    {
        var receptionists = new[]
        {
            (
                NameAr: "سارة أحمد",
                NameEn: "Sara Ahmad",
                Email: "reception1.demo@dcms.local"
            ),
            (
                NameAr: "محمد خالد",
                NameEn: "Mohammad Khaled",
                Email: "reception2.demo@dcms.local"
            )
        };

        var passwordHasher = new PasswordHasher<User>();

        foreach (var item in receptionists)
        {
            var exists = await context.Users.AnyAsync(
                u => u.Email == item.Email,
                cancellationToken);

            if (exists)
            {
                continue;
            }

            var user = new User
            {
                FullNameAr = item.NameAr,
                FullNameEn = item.NameEn,
                Email = item.Email,
                Role = UserRole.Receptionist,
                IsActive = true,
                FailedLoginCount = 0
            };

            user.PasswordHash =
                passwordHasher.HashPassword(user, password);

            context.Users.Add(user);
        }

        await context.SaveChangesAsync(cancellationToken);
    }

    // ==================================================
    // DOCTORS
    // ==================================================

    private static async Task SeedDoctorsAsync(
        ApplicationDbContext context,
        string password,
        CancellationToken cancellationToken)
    {
        var specialties = await context.Specialties
            .AsNoTracking()
            .OrderBy(s => s.SpecialtyId)
            .ToListAsync(cancellationToken);

        if (specialties.Count == 0)
        {
            throw new InvalidOperationException(
                "Specialties must be seeded before doctors.");
        }

        var doctors = new[]
        {
            (
                NameAr: "أحمد العلي",
                NameEn: "Ahmad Alali",
                Fee: 20m
            ),
            (
                NameAr: "رنا الخطيب",
                NameEn: "Rana Alkhateeb",
                Fee: 25m
            ),
            (
                NameAr: "عمر الحسن",
                NameEn: "Omar Alhassan",
                Fee: 30m
            ),
            (
                NameAr: "نور إبراهيم",
                NameEn: "Nour Ibrahim",
                Fee: 25m
            ),
            (
                NameAr: "خالد محمود",
                NameEn: "Khaled Mahmoud",
                Fee: 20m
            )
        };

        var passwordHasher = new PasswordHasher<User>();

        for (var i = 0; i < doctors.Length; i++)
        {
            var number = i + 1;

            var email =
                $"doctor{number}.demo@dcms.local";

            var license =
                $"CLINORA-DEMO-{number:D3}";

            var exists = await context.Users.AnyAsync(
                u => u.Email == email,
                cancellationToken);

            if (exists)
            {
                continue;
            }

            var licenseExists =
                await context.Doctors.AnyAsync(
                    d => d.LicenseNumber == license,
                    cancellationToken);

            if (licenseExists)
            {
                throw new InvalidOperationException(
                    $"Demo license already exists: {license}");
            }

            var user = new User
            {
                FullNameAr = doctors[i].NameAr,
                FullNameEn = doctors[i].NameEn,
                Email = email,
                Role = UserRole.Doctor,
                IsActive = true,
                FailedLoginCount = 0
            };

            user.PasswordHash =
                passwordHasher.HashPassword(user, password);

            var doctor = new Doctor
            {
                User = user,

                SpecialtyId =
                    specialties[i % specialties.Count]
                        .SpecialtyId,

                LicenseNumber = license,

                Phone = $"094410{number:D4}",

                ConsultationFee = doctors[i].Fee
            };

            user.Doctor = doctor;

            // Working days: Sunday - Thursday

            var workingDays = new[]
            {
                DayOfWeek.Sunday,
                DayOfWeek.Monday,
                DayOfWeek.Tuesday,
                DayOfWeek.Wednesday,
                DayOfWeek.Thursday
            };

            foreach (var day in workingDays)
            {
                var schedule = new DoctorSchedule(
                    doctorId: 0,
                    dayOfWeek: day,
                    startTime: new TimeOnly(9, 0),
                    endTime: new TimeOnly(15, 0),
                    slotMinutes: 30)
                {
                    Doctor = doctor
                };

                doctor.Schedules.Add(schedule);
            }

            context.Users.Add(user);
        }

        await context.SaveChangesAsync(cancellationToken);
    }

    // ==================================================
    // SERVICES
    // ==================================================

    private static async Task SeedServicesAsync(
        ApplicationDbContext context,
        CancellationToken cancellationToken)
    {
        var baseServices = ServiceSeeder.CreateBaseServices();
        decimal[] demoPrices = [15m, 10m, 30m, 20m, 40m, 15m, 90m, 35m, 100m, 150m, 300m, 120m];
        var extraServices = new[]
        {
            CreateService(
                13, "علاج اللثة", "Gum Treatment",
                "Periodontics", 50m, 30),

            CreateService(
                14, "زراعة الأسنان", "Dental Implant",
                "Surgery", 400m, 60),

            CreateService(
                15, "حشوة زجاجية", "Glass Ionomer Filling",
                "Restorative", 30m, 30),

            CreateService(
                16, "متابعة التقويم", "Braces Adjustment",
                "Orthodontics", 25m, 20),

            CreateService(
                17, "قلع سن لبني", "Primary Tooth Extraction",
                "Pediatric", 20m, 20),

            CreateService(
                18, "سد الشقوق السنية", "Dental Sealant",
                "Preventive", 25m, 20),

            CreateService(
                19, "تركيب جسر سني", "Dental Bridge",
                "Prosthodontics", 250m, 60),

            CreateService(
                20, "فحص متابعة", "Follow-up Examination",
                "Diagnostic", 10m, 15)
        };

        var baseCodes = baseServices.Select(service => service.Code);
        var legacyCodes = Enumerable.Range(1, baseServices.Length).Select(GetDemoServiceCode);
        var catalogCodes = baseCodes.Concat(legacyCodes)
            .Concat(extraServices.Select(service => service.Code))
            .ToArray();

        var catalog = await context.Services
            .Where(service => catalogCodes.Contains(service.Code.ToUpper()))
            .ToDictionaryAsync(service => service.Code, StringComparer.OrdinalIgnoreCase, cancellationToken);

        for (var index = 0; index < baseServices.Length; index++)
        {
            var template = baseServices[index];
            var service = catalog[template.Code];
            catalog.TryGetValue(GetDemoServiceCode(index + 1), out var legacy);
            var legacyNameEn = template.Code == "SRV011" ? "Braces" : template.NameEn;

            var matchingLegacy = legacy is not null && MatchesService(legacy, template, legacyNameEn)
                ? legacy
                : null;

            if (!service.IsActive && service.DefaultPrice == 0m &&
                MatchesService(service, template, template.NameEn))
            {
                service.DefaultPrice = matchingLegacy?.DefaultPrice ?? demoPrices[index];
                service.IsActive = true;
            }

            if (service.IsActive && matchingLegacy is not null)
            {
                matchingLegacy.IsActive = false;
            }
        }

        context.Services.AddRange(
            extraServices.Where(service => !catalog.ContainsKey(service.Code)));

        await context.SaveChangesAsync(cancellationToken);
    }

    private static bool MatchesService(Service service, Service expected, string nameEn)
    {
        return service.NameAr == expected.NameAr &&
               service.NameEn == nameEn &&
               service.Category == expected.Category &&
               service.DurationMinutes == expected.DurationMinutes;
    }

    private static string GetDemoServiceCode(int number) => $"DEMO-SRV-{number:D3}";

    private static Service CreateService(
        int number,
        string nameAr,
        string nameEn,
        string category,
        decimal price,
        short duration)
    {
        return new Service
        {
            Code = GetDemoServiceCode(number),
            NameAr = nameAr,
            NameEn = nameEn,
            Category = category,
            DefaultPrice = price,
            DurationMinutes = duration,
            IsActive = true
        };
    }

    // ==================================================
    // PATIENTS
    // ==================================================

    private static async Task SeedPatientsAsync(
        ApplicationDbContext context,
        CancellationToken cancellationToken)
    {
        var firstNames = new[]
        {
            "أحمد", "محمد", "عمر", "خالد", "يوسف",
            "علي", "محمود", "حسن", "إبراهيم", "سامي",
            "أنس", "ياسر", "باسل", "فادي", "كريم",
            "سارة", "نور", "رنا", "ريم", "مريم",
            "هدى", "ليلى", "آية", "دانا", "هبة",
            "لمى", "فرح", "جنى", "سلمى", "ندى"
        };

        var lastNames = new[]
        {
            "الأحمد", "العلي", "الخطيب",
            "الحسن", "محمود", "إبراهيم"
        };

        var addresses = new[]
        {
            "دمشق",
            "حلب",
            "حمص",
            "حماة",
            "ريف دمشق"
        };

        var conditions = await context.MedicalConditions
            .AsNoTracking()
            .OrderBy(c => c.ConditionId)
            .Select(c => c.ConditionId)
            .ToListAsync(cancellationToken);

        for (var i = 0; i < firstNames.Length; i++)
        {
            var number = i + 1;

            var nationalId =
                $"DEMO-PAT-{number:D4}";

            var exists = await context.Patients.AnyAsync(
                p => p.NationalId == nationalId,
                cancellationToken);

            if (exists)
            {
                continue;
            }

            var patient = new Patient
            {
                FullName =
                    $"{firstNames[i]} {lastNames[i % lastNames.Length]}",

                NationalId = nationalId,

                Phone = $"094420{number:D4}",

                DateOfBirth = new DateOnly(
                    1970 + (i * 7 % 45),
                    (i % 12) + 1,
                    (i % 28) + 1),

                Gender = i < 15
                    ? Gender.Male
                    : Gender.Female,

                Address =
                    addresses[i % addresses.Length]
            };

            if (conditions.Count > 0 && i % 3 == 0)
            {
                patient.PatientConditions.Add(
                    new PatientCondition
                    {
                        Patient = patient,

                        ConditionId =
                            conditions[i % conditions.Count]
                    });
            }

            if (conditions.Count > 1 && i % 5 == 0)
            {
                patient.PatientConditions.Add(
                    new PatientCondition
                    {
                        Patient = patient,

                        ConditionId =
                            conditions[(i + 1) % conditions.Count]
                    });
            }

            context.Patients.Add(patient);
        }

        await context.SaveChangesAsync(cancellationToken);
    }
}
