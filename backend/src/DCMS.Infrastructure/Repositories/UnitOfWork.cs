using System.Data;
using DCMS.Application.Interfaces.Repositories;
using DCMS.Application.Exceptions;
using DCMS.Infrastructure.Persistence;
using DCMS.Infrastructure.Exceptions;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace DCMS.Infrastructure.Repositories;

internal sealed class UnitOfWork : IUnitOfWork
{
    private readonly ApplicationDbContext _context;

    private readonly Dictionary<Type, object> _repositories = new();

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
                .IsUniqueConstraintViolation(
                    exception,
                    "UX_Users_Email"))
        {
            throw new ConflictException(
                "A user with this email already exists.");
        }

        // NEW: Doctor license number protection
        catch (DbUpdateException exception)
            when (SqlServerExceptionHelper
                .IsUniqueConstraintViolation(
                    exception,
                    "UX_Doctors_LicenseNumber"))
        {
            throw new ConflictException(
                "A doctor with this license number already exists.");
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

    public async Task ExecuteInTransactionAsync(
        Func<CancellationToken, Task> operation,
        CancellationToken cancellationToken = default)
    {
        await ExecuteInTransactionAsync<bool>(
            async token =>
            {
                await operation(token);

                return true;
            },
            cancellationToken);
    }

    public async Task<TResult>
        ExecuteInTransactionAsync<TResult>(
            Func<CancellationToken, Task<TResult>> operation,
            CancellationToken cancellationToken = default)
    {
        if (_context.Database.CurrentTransaction is not null)
        {
            throw new InvalidOperationException(
                "Nested transactions are not supported.");
        }

        await using var transaction =
            await _context.Database.BeginTransactionAsync(
                IsolationLevel.Serializable,
                cancellationToken);

        try
        {
            var result = await operation(
                cancellationToken);

            await transaction.CommitAsync(
                cancellationToken);

            return result;
        }
        catch (Exception exception)
        {
            _context.ChangeTracker.Clear();

            if (IsDeadlock(exception))
            {
                throw new ConcurrencyException(
                    "A concurrent operation caused a conflict. Please retry.");
            }

            throw;
        }
    }

    private static bool IsDeadlock(Exception exception)
    {
        for (Exception? current = exception;
             current is not null;
             current = current.InnerException)
        {
            if (current is SqlException sqlException &&
                sqlException.Number == 1205)
            {
                return true;
            }
        }

        return false;
    }
}