using System;
using System.Collections.Generic;
using System.Text;
namespace DCMS.Application.Exceptions;

public sealed class ConcurrencyException
    : System.Exception
{
    public ConcurrencyException(string message)
        : base(message)
    {
    }
}
