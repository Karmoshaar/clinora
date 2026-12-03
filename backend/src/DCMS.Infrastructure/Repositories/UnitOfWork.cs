using DCMS.Application.Interfaces.Repositories;
using DCMS.Application.Exceptions;
using DCMS.Infrastructure.Persistence;
using DCMS.Infrastructure.Exceptions;
using Microsoft.EntityFrameworkCore;

using System;
using System.Collections.Generic;
using System.Text;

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
        try
        {
            return await _context.SaveChangesAsync(
                cancellationToken);
        }
        catch (DbUpdateException exception)
            when (SqlServerExceptionHelper
                .IsUniqueConstraintViolation(
                    exception,
                    "UX_Patients_NationalId"))
        {
            throw new ConflictException(
                "A patient with this national ID already exists.");
        }
        catch (DbUpdateException exception)
            when (SqlServerExceptionHelper
                .IsUniqueConstraintViolation(exception))
        {
            throw new ConflictException(
                "A record with the same unique value already exists.");
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConcurrencyException(
                "The resource was modified by another request.");
        }

    }
}
