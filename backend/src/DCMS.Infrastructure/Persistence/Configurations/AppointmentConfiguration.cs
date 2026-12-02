using DCMS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DCMS.Infrastructure.Persistence.Configurations;

public sealed class AppointmentConfiguration : IEntityTypeConfiguration<Appointment>
{
    public void Configure(EntityTypeBuilder<Appointment> builder)
    {
        builder.ToTable("Appointments", table =>
        {
            table.HasCheckConstraint("CK_Appointments_TimeRange", "[EndTime] > [StartTime]");
            table.HasCheckConstraint(
                "CK_Appointments_Status",
                "[Status] IN (N'Scheduled', N'CheckedIn', N'InProgress', N'Completed', N'Cancelled', N'NoShow')");
            table.UseSqlOutputClause(false);
        });

        builder.HasKey(appointment => appointment.AppointmentId);
        builder.Property(appointment => appointment.AppointmentId).UseIdentityColumn();

        builder.Property(appointment => appointment.StartTime).HasPrecision(0);
        builder.Property(appointment => appointment.EndTime).HasPrecision(0);
        builder.Property(appointment => appointment.Status).HasConversion<string>().HasMaxLength(20);
        builder.Property(appointment => appointment.IsWalkIn).HasDefaultValue(false);
        builder.Property(appointment => appointment.Notes).HasMaxLength(500).IsRequired(false);

        builder.HasOne(appointment => appointment.Patient)
            .WithMany(patient => patient.Appointments)
            .HasForeignKey(appointment => appointment.PatientId)
            .OnDelete(DeleteBehavior.NoAction);

        builder.HasOne(appointment => appointment.Doctor)
            .WithMany(doctor => doctor.Appointments)
            .HasForeignKey(appointment => appointment.DoctorId)
            .OnDelete(DeleteBehavior.NoAction);

        builder.HasOne(appointment => appointment.CreatedByUser)
            .WithMany(user => user.CreatedAppointments)
            .HasForeignKey(appointment => appointment.CreatedByUserId)
            .OnDelete(DeleteBehavior.NoAction);

        builder.HasIndex(appointment => new { appointment.DoctorId, appointment.AppointmentDate })
            .HasDatabaseName("IX_Appointments_DocDate")
            .IsClustered(false);
    }
}
