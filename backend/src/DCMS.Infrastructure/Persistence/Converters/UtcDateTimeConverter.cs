using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace DCMS.Infrastructure.Persistence.Converters;

internal static class UtcDateTimeConverter
{
    public static ValueConverter<DateTime, DateTime> Instance { get; } = new(
        value => value.Kind == DateTimeKind.Local ? value.ToUniversalTime() : value,
        value => DateTime.SpecifyKind(value, DateTimeKind.Utc));
}
