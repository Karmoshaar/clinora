using DCMS.Domain.Entities;
using DCMS.Domain.Enums;
using DCMS.Infrastructure.Persistence.Converters;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DCMS.Infrastructure.Persistence.Configurations;

public sealed class AuditLogConfiguration : IEntityTypeConfiguration<AuditLog>
{
    public void Configure(EntityTypeBuilder<AuditLog> builder)
    {
        builder.ToTable("AuditLogs", table =>
        {
            table.HasCheckConstraint(
                "CK_AuditLogs_ActionType",
                "[ActionType] COLLATE Latin1_General_100_BIN2 IN (N'INSERT', N'UPDATE', N'DELETE')");
        });

        builder.HasKey(log => log.LogId);
        builder.Property(log => log.LogId).UseIdentityColumn();

        builder.Property(log => log.TableName).HasMaxLength(128);
        builder.Property(log => log.ActionType)
            .HasConversion(action => action.ToString().ToUpperInvariant(), value => Enum.Parse<AuditActionType>(value, true))
            .HasMaxLength(10);
        builder.Property(log => log.RecordId).HasMaxLength(50);
        builder.Property(log => log.ChangedAt)
            .HasConversion(UtcDateTimeConverter.Instance)
            .HasDefaultValueSql("SYSUTCDATETIME()");

        builder.HasOne(log => log.PerformedByUser)
            .WithMany(user => user.AuditLogs)
            .HasForeignKey(log => log.PerformedByUserId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
