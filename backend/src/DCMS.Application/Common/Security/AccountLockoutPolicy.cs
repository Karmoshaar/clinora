using System;
using System.Collections.Generic;
using System.Text;

namespace DCMS.Application.Common.Security;

public static class AccountLockoutPolicy
{
    public const int MaxFailedAttempts = 5;

    public const int LockoutDurationMinutes = 15;
}
