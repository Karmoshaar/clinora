using DCMS.Application.Interfaces.Repositories;
using DCMS.Domain.Entities;
using DCMS.Domain.Enums;
using DCMS.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace DCMS.Infrastructure.Repositories;

internal sealed class UserRepository
    : Repository<User>, IUserRepository
{
    public UserRepository(ApplicationDbContext context)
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

    public async Task<(IReadOnlyList<User> Items, int TotalCount)>
        SearchAsync(
            string? search,
            UserRole? role,
            bool? isActive,
            int pageNumber,
            int pageSize,
            CancellationToken cancellationToken = default)
    {
        if (pageNumber < 1 || pageNumber > 100_000)
        {
            throw new ArgumentOutOfRangeException(
                nameof(pageNumber));
        }

        if (pageSize < 1 || pageSize > 100)
        {
            throw new ArgumentOutOfRangeException(
                nameof(pageSize));
        }

        IQueryable<User> query = _dbSet.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var searchTerm = search.Trim();

            query = query.Where(user =>
                user.FullNameAr.Contains(searchTerm) ||
                user.FullNameEn.Contains(searchTerm) ||
                user.Email.Contains(searchTerm));
        }

        if (role.HasValue)
        {
            query = query.Where(user =>
                user.Role == role.Value);
        }

        if (isActive.HasValue)
        {
            query = query.Where(user =>
                user.IsActive == isActive.Value);
        }

        var totalCount = await query.CountAsync(
            cancellationToken);

        var items = await query
            .OrderBy(user => user.FullNameAr)
            .ThenBy(user => user.UserId)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return (items, totalCount);
    }

    public async Task<int> CountActiveAdminsAsync(
        CancellationToken cancellationToken = default)
    {
        return await _dbSet.CountAsync(
            user =>
                user.Role == UserRole.Admin &&
                user.IsActive,
            cancellationToken);
    }
}