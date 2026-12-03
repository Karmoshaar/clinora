using System;
using System.Collections.Generic;
using System.Text;
namespace DCMS.Application.Exceptions;

public sealed class AuthenticationException : System.Exception
{
    public AuthenticationException(string message)
        : base(message)
    {
    }
}
