using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Domain.Entities;

namespace DCMS.Application.Interfaces.Repositories;

public interface IRefreshTokenRepository
    : IRepository<RefreshToken>
{
    Task<RefreshToken?> GetByTokenHashAsync(
        string tokenHash,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<RefreshToken>> GetActiveByUserIdAsync(
        int userId,
        CancellationToken cancellationToken = default);
}