using DCMS.Domain.Entities;
using DCMS.Infrastructure.Persistence.Converters;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DCMS.Infrastructure.Persistence.Configurations;

public sealed class VisitConfiguration : IEntityTypeConfiguration<Visit>
{
    public void Configure(EntityTypeBuilder<Visit> builder)
    {
        builder.ToTable("Visits");

        builder.HasKey(visit => visit.VisitId);
        builder.Property(visit => visit.VisitId).UseIdentityColumn();

        builder.Property(visit => visit.Diagnosis).HasMaxLength(1000);
        builder.Property(visit => visit.DoctorNotes).HasMaxLength(2000).IsRequired(false);

        builder.Property(visit => visit.VisitDate)
            .HasConversion(UtcDateTimeConverter.Instance)
            .HasDefaultValueSql("SYSUTCDATETIME()");

        builder.HasIndex(visit => visit.AppointmentId)
            .HasDatabaseName("UX_Visits_AppointmentId")
            .IsUnique();

        builder.HasOne(visit => visit.Appointment)
            .WithOne(appointment => appointment.Visit)
            .HasForeignKey<Visit>(visit => visit.AppointmentId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
