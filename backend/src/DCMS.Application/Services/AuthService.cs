using DCMS.Application.Common.Enums;
using DCMS.Application.Common.Security;
using DCMS.Application.DTOs.Auth;
using DCMS.Application.Exceptions;
using DCMS.Application.Interfaces.Repositories;
using DCMS.Application.Interfaces.Services;
using DCMS.Domain.Entities;
using FluentValidation;

namespace DCMS.Application.Services;

internal sealed class AuthService : IAuthService
{
    private const string InvalidCredentialsMessage =
        "Invalid email or password.";
    private readonly IValidator<ChangePasswordRequestDto>
    _changePasswordValidator;
    private const string InvalidRefreshTokenMessage =
        "Invalid or expired refresh token.";

    private readonly IUserRepository _userRepository;
    private readonly IRefreshTokenRepository _refreshTokenRepository;
    private readonly IPasswordHashingService _passwordHashingService;
    private readonly ITokenService _tokenService;
    private readonly IUnitOfWork _unitOfWork;

    private readonly IValidator<LoginRequestDto> _loginValidator;
    private readonly IValidator<RefreshTokenRequestDto> _refreshValidator;
    private readonly IValidator<LogoutRequestDto> _logoutValidator;

    // ==========================================
    // Constructor
    // ==========================================

    public AuthService(
        IUserRepository userRepository,
        IRefreshTokenRepository refreshTokenRepository,
        IPasswordHashingService passwordHashingService,
        ITokenService tokenService,
        IUnitOfWork unitOfWork,
        IValidator<LoginRequestDto> loginValidator,
        IValidator<RefreshTokenRequestDto> refreshValidator,
         IValidator<ChangePasswordRequestDto> changePasswordValidator,
        IValidator<LogoutRequestDto> logoutValidator)
    {
        _userRepository = userRepository;
        _refreshTokenRepository = refreshTokenRepository;
        _passwordHashingService = passwordHashingService;
        _tokenService = tokenService;
        _unitOfWork = unitOfWork;
        _changePasswordValidator = changePasswordValidator;
        _loginValidator = loginValidator;
        _refreshValidator = refreshValidator;
        _logoutValidator = logoutValidator;
    }

    // Transaction wrappers

    public async Task<LoginResponseDto> LoginAsync(
        LoginRequestDto request,
        CancellationToken cancellationToken = default)
    {
        AuthenticationException? authenticationError = null;

        var response = await _unitOfWork
            .ExecuteInTransactionAsync<LoginResponseDto?>(
                async token =>
                {
                    try
                    {
                        return await LoginCoreAsync(
                            request,
                            token);
                    }
                    catch (AuthenticationException exception)
                    {
                        authenticationError = exception;

                        return null;
                    }
                },
                cancellationToken);

        // Throw only after committing failed login attempts
        if (authenticationError is not null)
        {
            throw authenticationError;
        }

        return response
            ?? throw new InvalidOperationException(
                "Authentication response was not generated.");
    }

    public async Task<LoginResponseDto> RefreshAsync(
        RefreshTokenRequestDto request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            return await _unitOfWork
                .ExecuteInTransactionAsync<LoginResponseDto>(
                    token => RefreshCoreAsync(request, token),
                    cancellationToken);
        }
        catch (ConcurrencyException)
        {
            throw new AuthenticationException(
                InvalidRefreshTokenMessage);
        }
    }

    public async Task LogoutAsync(
        LogoutRequestDto request,
        CancellationToken cancellationToken = default)
    {
        await _unitOfWork.ExecuteInTransactionAsync(
            token => LogoutCoreAsync(request, token),
            cancellationToken);
    }

    public async Task ChangePasswordAsync(
        int userId,
        ChangePasswordRequestDto request,
        CancellationToken cancellationToken = default)
    {
        await _unitOfWork.ExecuteInTransactionAsync(
            token => ChangePasswordCoreAsync(userId, request, token),
            cancellationToken);
    }

    // ==========================================
    // Login
    // ==========================================

    private async Task<LoginResponseDto> LoginCoreAsync(
        LoginRequestDto request,
        CancellationToken cancellationToken = default)
    {
        // Validate request
        await _loginValidator.ValidateAndThrowAsync(
            request,
            cancellationToken);

        // Find user
        var user = await _userRepository.GetByEmailAsync(
            request.Email.Trim(),
            cancellationToken);

        // Check account status
        if (user is null || !user.IsActive)
        {
            throw new AuthenticationException(
                InvalidCredentialsMessage);
        }

        var now = DateTime.UtcNow;

        // Check active account lockout
        if (user.LockoutEndAt.HasValue &&
            user.LockoutEndAt.Value > now)
        {
            throw new AuthenticationException(
                InvalidCredentialsMessage);
        }

        // Reset expired lockout
        if (user.LockoutEndAt.HasValue &&
            user.LockoutEndAt.Value <= now)
        {
            user.FailedLoginCount = 0;
            user.LockoutEndAt = null;
        }

        // Verify password
        var verificationResult =
            _passwordHashingService.VerifyPassword(
                user,
                request.Password);

        // Handle invalid password
        if (verificationResult ==
            PasswordVerificationStatus.Failed)
        {
            await HandleFailedLoginAsync(
                user,
                now,
                cancellationToken);

            throw new AuthenticationException(
                InvalidCredentialsMessage);
        }

        // Upgrade password hash if required
        if (verificationResult ==
            PasswordVerificationStatus.SuccessRehashNeeded)
        {
            user.PasswordHash =
                _passwordHashingService.HashPassword(
                    user,
                    request.Password);
        }

        // Reset failed login attempts
        user.FailedLoginCount = 0;
        user.LockoutEndAt = null;

        // Generate authentication response
        var response = CreateAuthenticationResponse(user);

        // Save user changes and refresh token
        await _unitOfWork.SaveChangesAsync(
            cancellationToken);

        return response;
    }

    // ==========================================
    // Refresh Token Rotation
    // ==========================================

    private async Task<LoginResponseDto> RefreshCoreAsync(
        RefreshTokenRequestDto request,
        CancellationToken cancellationToken = default)
    {
        // Validate request
        await _refreshValidator.ValidateAndThrowAsync(
            request,
            cancellationToken);

        // Hash incoming refresh token
        var tokenHash = _tokenService.HashRefreshToken(
            request.RefreshToken);

        // Find stored refresh token
        var storedToken =
            await _refreshTokenRepository.GetByTokenHashAsync(
                tokenHash,
                cancellationToken);

        if (storedToken is null)
        {
            throw new AuthenticationException(
                InvalidRefreshTokenMessage);
        }

        var now = DateTime.UtcNow;

        // Check expiration and revocation
        if (storedToken.RevokedAt.HasValue ||
            storedToken.ExpiresAt <= now)
        {
            throw new AuthenticationException(
                InvalidRefreshTokenMessage);
        }

        // Check user status
        var user = storedToken.User;

        if (!user.IsActive ||
            (user.LockoutEndAt.HasValue &&
             user.LockoutEndAt.Value > now))
        {
            throw new AuthenticationException(
                InvalidRefreshTokenMessage);
        }

        // Revoke old refresh token
        storedToken.RevokedAt = now;

        // Generate new access and refresh tokens
        var response = CreateAuthenticationResponse(user);

        // Save changes atomically
        try
        {
            await _unitOfWork.SaveChangesAsync(
                cancellationToken);
        }
        catch (ConcurrencyException)
        {
            throw new AuthenticationException(
                InvalidRefreshTokenMessage);
        }

        return response;
    }

    // ==========================================
    // Logout
    // ==========================================

    private async Task LogoutCoreAsync(
        LogoutRequestDto request,
        CancellationToken cancellationToken = default)
    {
        // Validate request
        await _logoutValidator.ValidateAndThrowAsync(
            request,
            cancellationToken);

        // Hash incoming refresh token
        var tokenHash = _tokenService.HashRefreshToken(
            request.RefreshToken);

        // Find stored refresh token
        var storedToken =
            await _refreshTokenRepository.GetByTokenHashAsync(
                tokenHash,
                cancellationToken);

        // Logout is idempotent
        if (storedToken is null ||
            storedToken.RevokedAt.HasValue)
        {
            return;
        }

        // Revoke refresh token
        storedToken.RevokedAt = DateTime.UtcNow;

        await _unitOfWork.SaveChangesAsync(
            cancellationToken);
    }

    // ==========================================
    // Private Helper: Failed Login
    // ==========================================

    private async Task HandleFailedLoginAsync(
        User user,
        DateTime now,
        CancellationToken cancellationToken)
    {
        user.FailedLoginCount = (byte)Math.Min(
            user.FailedLoginCount + 1,
            AccountLockoutPolicy.MaxFailedAttempts);

        if (user.FailedLoginCount >=
            AccountLockoutPolicy.MaxFailedAttempts)
        {
            user.LockoutEndAt = now.AddMinutes(
                AccountLockoutPolicy.LockoutDurationMinutes);
        }

        await _unitOfWork.SaveChangesAsync(
            cancellationToken);
    }

    // ==========================================
    // Private Helper: Generate Authentication
    // Response
    // ==========================================

    private LoginResponseDto CreateAuthenticationResponse(
        User user)
    {
        var accessToken =
            _tokenService.GenerateAccessToken(user);

        var refreshToken =
            _tokenService.GenerateRefreshToken();

        var refreshTokenEntity = new RefreshToken
        {
            UserId = user.UserId,
            TokenHash = refreshToken.TokenHash,
            ExpiresAt = refreshToken.ExpiresAt,
            RevokedAt = null
        };

        _refreshTokenRepository.Add(
            refreshTokenEntity);

        return new LoginResponseDto
        {
            AccessToken = accessToken.Token,

            RefreshToken = refreshToken.Token,

            AccessTokenExpiresAt =
                accessToken.ExpiresAt,

            RefreshTokenExpiresAt =
                refreshToken.ExpiresAt,

            TokenType = "Bearer",

            User = new AuthenticatedUserDto
            {
                UserId = user.UserId,
                FullNameAr = user.FullNameAr,
                FullNameEn = user.FullNameEn,
                Email = user.Email,
                Role = user.Role.ToString()
            }
        };
    }

    private async Task ChangePasswordCoreAsync(
        int userId,
        ChangePasswordRequestDto request,
        CancellationToken cancellationToken = default)
    {
        // 1. Validate request

        await _changePasswordValidator.ValidateAndThrowAsync(
            request,
            cancellationToken);

        // 2. Retrieve user

        var user = await _userRepository.GetByIdAsync(
            userId,
            cancellationToken);

        if (user is null || !user.IsActive)
        {
            throw new AuthenticationException(
                "Invalid or inactive account.");
        }

        // 3. Check account lockout

        var now = DateTime.UtcNow;

        if (user.LockoutEndAt.HasValue &&
            user.LockoutEndAt.Value > now)
        {
            throw new AuthenticationException(
                "Account is temporarily locked.");
        }

        // 4. Verify current password

        var verificationResult =
            _passwordHashingService.VerifyPassword(
                user,
                request.CurrentPassword);

        if (verificationResult ==
            PasswordVerificationStatus.Failed)
        {
            throw new AuthenticationException(
                "Current password is incorrect.");
        }

        // 5. Generate new password hash

        user.PasswordHash =
            _passwordHashingService.HashPassword(
                user,
                request.NewPassword);

        // 6. Reset account lockout information

        user.FailedLoginCount = 0;
        user.LockoutEndAt = null;

        // 7. Retrieve active refresh tokens

        var activeTokens =
            await _refreshTokenRepository.GetActiveByUserIdAsync(
                userId,
                cancellationToken);

        // 8. Revoke all active refresh tokens

        foreach (var token in activeTokens)
        {
            token.RevokedAt = now;
        }

        // 9. Save changes atomically

        await _unitOfWork.SaveChangesAsync(
            cancellationToken);
    }
}
