using System;
using System.Collections.Generic;
using System.Text;

using DCMS.Application.Common.Enums;
using DCMS.Domain.Entities;

namespace DCMS.Application.Interfaces.Services;

public interface IPasswordHashingService
{
    string HashPassword(
        User user,
        string password);

    PasswordVerificationStatus VerifyPassword(
        User user,
        string password);
}
