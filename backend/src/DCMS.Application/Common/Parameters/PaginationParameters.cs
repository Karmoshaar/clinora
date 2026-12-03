using System;
using System.Collections.Generic;
using System.Text;
namespace DCMS.Application.Common.Parameters;

public class PaginationParameters
{
    public const int DefaultPageSize = 10;

    public const int MaxPageSize = 100;

    public const int MaxPageNumber = 100000;

    public int PageNumber { get; set; } = 1;

    public int PageSize { get; set; } = DefaultPageSize;
}