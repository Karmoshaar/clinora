using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using System.Linq;

namespace DCMS.Infrastructure.Exceptions;

internal static class SqlServerExceptionHelper
{
    private const int DuplicateIndexError = 2601;

    private const int DuplicateConstraintError = 2627;

    public static bool IsUniqueConstraintViolation(
        DbUpdateException exception)
    {
        if (exception.InnerException
            is not SqlException sqlException)
        {
            return false;
        }

        return sqlException.Errors
            .Cast<SqlError>()
            .Any(error =>
                error.Number == DuplicateIndexError ||
                error.Number == DuplicateConstraintError);
    }

    public static bool IsUniqueConstraintViolation(
        DbUpdateException exception,
        string constraintName)
    {
        if (exception.InnerException
            is not SqlException sqlException)
        {
            return false;
        }

        return sqlException.Errors
            .Cast<SqlError>()
            .Any(error =>
                (error.Number == DuplicateIndexError ||
                 error.Number == DuplicateConstraintError)
                &&
                error.Message.Contains(
                    $"'{constraintName}'",
                    StringComparison.OrdinalIgnoreCase));
    }
}