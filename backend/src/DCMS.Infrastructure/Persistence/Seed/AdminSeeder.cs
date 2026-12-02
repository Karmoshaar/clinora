using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Domain.Entities;
using DCMS.Domain.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace DCMS.Infrastructure.Persistence.Seed;

internal static class AdminSeeder
{
    public static async Task SeedAsync(
        ApplicationDbContext context,
        IConfiguration configuration,
        CancellationToken cancellationToken = default)
    {
        if (!configuration.GetValue<bool>("SeedAdmin:Enabled"))
        {
            return;
        }

        var adminExists = await context.Users
            .AnyAsync(
                u => u.Role == UserRole.Admin,
                cancellationToken);

        if (adminExists)
        {
            return;
        }

        var email = configuration["SeedAdmin:Email"];
        var password = configuration["SeedAdmin:Password"];
        var fullNameAr = configuration["SeedAdmin:FullNameAr"];
        var fullNameEn = configuration["SeedAdmin:FullNameEn"];

        if (string.IsNullOrWhiteSpace(email) ||
            string.IsNullOrWhiteSpace(password) ||
            string.IsNullOrWhiteSpace(fullNameAr) ||
            string.IsNullOrWhiteSpace(fullNameEn))
        {
            throw new InvalidOperationException(
                "Admin seed configuration is incomplete.");
        }

        if (password.Length < 12)
        {
            throw new InvalidOperationException(
                "Admin password must contain at least 12 characters.");
        }

        email = email.Trim().ToLowerInvariant();

        var emailExists = await context.Users
            .AnyAsync(
                u => u.Email == email,
                cancellationToken);

        if (emailExists)
        {
            throw new InvalidOperationException(
                "Admin email is already registered.");
        }

        var admin = new User
        {
            FullNameAr = fullNameAr,
            FullNameEn = fullNameEn,
            Email = email,
            Role = UserRole.Admin,
            IsActive = true,
            FailedLoginCount = 0,
            LockoutEndAt = null
        };

        var passwordHasher = new PasswordHasher<User>();

        admin.PasswordHash = passwordHasher
            .HashPassword(admin, password);

        context.Users.Add(admin);

        await context.SaveChangesAsync(cancellationToken);
    }
}