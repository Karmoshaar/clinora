using System;
using System.Collections.Generic;
using System.Text;
namespace DCMS.Application.DTOs.Users;

public sealed class UserQueryDto
{
    public string? Search { get; init; }

    public string? Role { get; init; }

    public bool? IsActive { get; init; }

    public int PageNumber { get; init; } = 1;

    public int PageSize { get; init; } = 10;
}
