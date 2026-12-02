using System;
using System.Collections.Generic;
using System.Text;

using DCMS.Application.Interfaces.Repositories;
using DCMS.Infrastructure.Persistence;

namespace DCMS.Infrastructure.Repositories;

internal sealed class UnitOfWork : IUnitOfWork
{
    private readonly ApplicationDbContext _context;

    private readonly Dictionary<Type, object>
        _repositories = new();

    public UnitOfWork(ApplicationDbContext context)
    {
        _context = context;
    }

    public IRepository<T> GetRepository<T>()
        where T : class
    {
        var entityType = typeof(T);

        if (!_repositories.TryGetValue(
                entityType,
                out var repository))
        {
            repository = new Repository<T>(_context);

            _repositories.Add(
                entityType,
                repository);
        }

        return (IRepository<T>)repository;
    }

    public async Task<int> SaveChangesAsync(
        CancellationToken cancellationToken = default)
    {
        return await _context.SaveChangesAsync(
            cancellationToken);
    }
}
