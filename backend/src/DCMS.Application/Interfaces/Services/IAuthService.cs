using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Application.DTOs.Auth;

namespace DCMS.Application.Interfaces.Services;

public interface IAuthService
{
    Task<LoginResponseDto> LoginAsync(
        LoginRequestDto request,
        CancellationToken cancellationToken = default);

    Task<LoginResponseDto> RefreshAsync(
        RefreshTokenRequestDto request,
        CancellationToken cancellationToken = default);

    Task LogoutAsync(
        LogoutRequestDto request,
        CancellationToken cancellationToken = default);

    Task ChangePasswordAsync(
        int userId,
        ChangePasswordRequestDto request,
        CancellationToken cancellationToken = default);
}