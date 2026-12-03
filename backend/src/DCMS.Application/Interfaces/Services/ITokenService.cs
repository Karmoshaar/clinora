using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Application.Common.Models;
using DCMS.Domain.Entities;

namespace DCMS.Application.Interfaces.Services;

public interface ITokenService
{
    AccessTokenResult GenerateAccessToken(User user);

    RefreshTokenResult GenerateRefreshToken();

    string HashRefreshToken(string refreshToken);
}