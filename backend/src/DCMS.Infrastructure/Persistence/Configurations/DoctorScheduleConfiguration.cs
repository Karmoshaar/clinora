using DCMS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DCMS.Infrastructure.Persistence.Configurations;

public sealed class DoctorScheduleConfiguration : IEntityTypeConfiguration<DoctorSchedule>
{
    public void Configure(EntityTypeBuilder<DoctorSchedule> builder)
    {
        builder.ToTable("DoctorSchedules", table =>
        {
            table.HasCheckConstraint("CK_DoctorSchedules_DayOfWeek", "[DayOfWeek] BETWEEN 0 AND 6");
            table.HasCheckConstraint("CK_DoctorSchedules_TimeRange", "[EndTime] > [StartTime]");
            table.HasCheckConstraint("CK_DoctorSchedules_SlotMinutes", "[SlotMinutes] IN (15, 20, 30)");
        });

        builder.HasKey(schedule => schedule.ScheduleId);
        builder.Property(schedule => schedule.ScheduleId).UseIdentityColumn();

        builder.Property(schedule => schedule.DayOfWeek)
            .HasConversion(day => checked((byte)day), value => (DayOfWeek)value);

        builder.Property(schedule => schedule.StartTime).HasPrecision(0);
        builder.Property(schedule => schedule.EndTime).HasPrecision(0);

        builder.HasOne(schedule => schedule.Doctor)
            .WithMany(doctor => doctor.Schedules)
            .HasForeignKey(schedule => schedule.DoctorId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
