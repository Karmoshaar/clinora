using System;
using System.Collections.Generic;
using System.Text;
namespace DCMS.Application.Common.Enums;

public enum PasswordVerificationStatus
{
    Failed = 0,

    Success = 1,

    SuccessRehashNeeded = 2
}