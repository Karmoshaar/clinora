using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Application.Common.Enums;
using DCMS.Application.Interfaces.Services;
using DCMS.Domain.Entities;
using Microsoft.AspNetCore.Identity;

namespace DCMS.Infrastructure.Services.Auth;

internal sealed class PasswordHashingService
    : IPasswordHashingService
{
    private readonly IPasswordHasher<User> _passwordHasher;

    public PasswordHashingService(
        IPasswordHasher<User> passwordHasher)
    {
        _passwordHasher = passwordHasher;
    }

    public string HashPassword(
        User user,
        string password)
    {
        return _passwordHasher.HashPassword(
            user,
            password);
    }

    public PasswordVerificationStatus VerifyPassword(
        User user,
        string password)
    {
        var result = _passwordHasher.VerifyHashedPassword(
            user,
            user.PasswordHash,
            password);

        return result switch
        {
            PasswordVerificationResult.Success =>
                PasswordVerificationStatus.Success,

            PasswordVerificationResult.SuccessRehashNeeded =>
                PasswordVerificationStatus.SuccessRehashNeeded,

            _ => PasswordVerificationStatus.Failed
        };
    }
}