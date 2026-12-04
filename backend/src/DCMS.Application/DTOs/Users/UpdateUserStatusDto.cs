using System;
using System.Collections.Generic;
using System.Text;

namespace DCMS.Application.DTOs.Users;

public sealed class UpdateUserStatusDto
{
    public required bool IsActive { get; init; }
}
