using System;
using System.Collections.Generic;
using System.Text;
using DCMS.Application.Interfaces.Repositories;
using DCMS.Domain.Entities;
using DCMS.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace DCMS.Infrastructure.Repositories;

internal sealed class UserRepository
    : Repository<User>, IUserRepository
{
    public UserRepository(
        ApplicationDbContext context)
        : base(context)
    {
    }

    public async Task<User?> GetByEmailAsync(
        string email,
        CancellationToken cancellationToken = default)
    {
        var normalizedEmail = email.Trim();

        return await _dbSet.SingleOrDefaultAsync(
            user => user.Email == normalizedEmail,
            cancellationToken);
    }

    public async Task<bool> EmailExistsAsync(
        string email,
        int? excludedUserId = null,
        CancellationToken cancellationToken = default)
    {
        var normalizedEmail = email.Trim();

        return await _dbSet.AnyAsync(
            user =>
                user.Email == normalizedEmail &&
                (!excludedUserId.HasValue ||
                 user.UserId != excludedUserId.Value),
            cancellationToken);
    }
}