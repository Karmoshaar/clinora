using System;
using System.Collections.Generic;
using System.Text;
using System.Globalization;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using DCMS.Application.Common.Models;
using DCMS.Application.Interfaces.Services;
using DCMS.Domain.Entities;
using DCMS.Infrastructure.Settings;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace DCMS.Infrastructure.Services.Auth;

internal sealed class JwtTokenService : ITokenService
{
    private readonly JwtSettings _jwtSettings;

    public JwtTokenService(
        IOptions<JwtSettings> jwtSettings)
    {
        _jwtSettings = jwtSettings.Value;
    }

    public AccessTokenResult GenerateAccessToken(User user)
    {
        var now = DateTime.UtcNow;

        var expiresAt = now.AddMinutes(
            _jwtSettings.AccessTokenExpirationMinutes);

        var claims = new List<Claim>
        {
            new Claim(
                JwtRegisteredClaimNames.Sub,
                user.UserId.ToString(
                    CultureInfo.InvariantCulture)),

            new Claim(
                JwtRegisteredClaimNames.Jti,
                Guid.NewGuid().ToString()),

            new Claim(
                JwtRegisteredClaimNames.Iat,
                new DateTimeOffset(now)
                    .ToUnixTimeSeconds()
                    .ToString(CultureInfo.InvariantCulture),
                ClaimValueTypes.Integer64),

            new Claim(
                "role",
                user.Role.ToString())
        };

        var keyBytes = Convert.FromBase64String(
            _jwtSettings.SecretKey);

        var securityKey = new SymmetricSecurityKey(
            keyBytes);

        var credentials = new SigningCredentials(
            securityKey,
            SecurityAlgorithms.HmacSha256);

        var jwtToken = new JwtSecurityToken(
            issuer: _jwtSettings.Issuer,
            audience: _jwtSettings.Audience,
            claims: claims,
            notBefore: now,
            expires: expiresAt,
            signingCredentials: credentials);

        var token = new JwtSecurityTokenHandler()
            .WriteToken(jwtToken);

        return new AccessTokenResult
        {
            Token = token,
            ExpiresAt = expiresAt
        };
    }

    public RefreshTokenResult GenerateRefreshToken()
    {
        var randomBytes =
            RandomNumberGenerator.GetBytes(64);

        var refreshToken = Base64UrlEncoder.Encode(
            randomBytes);

        var tokenHash = HashRefreshToken(
            refreshToken);

        return new RefreshTokenResult
        {
            Token = refreshToken,

            TokenHash = tokenHash,

            ExpiresAt = DateTime.UtcNow.AddDays(
                _jwtSettings.RefreshTokenExpirationDays)
        };
    }

    public string HashRefreshToken(
        string refreshToken)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(
            refreshToken);

        var tokenBytes = Encoding.UTF8.GetBytes(
            refreshToken);

        var hashBytes = SHA256.HashData(tokenBytes);

        return Convert.ToHexString(hashBytes);
    }
}