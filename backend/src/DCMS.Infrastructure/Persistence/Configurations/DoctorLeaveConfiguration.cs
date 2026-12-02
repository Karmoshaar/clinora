using DCMS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DCMS.Infrastructure.Persistence.Configurations;

public sealed class DoctorLeaveConfiguration : IEntityTypeConfiguration<DoctorLeave>
{
    public void Configure(EntityTypeBuilder<DoctorLeave> builder)
    {
        builder.ToTable("DoctorLeaves", table =>
        {
            table.HasCheckConstraint("CK_DoctorLeaves_DateRange", "[EndDate] >= [StartDate]");
        });

        builder.HasKey(leave => leave.LeaveId);
        builder.Property(leave => leave.LeaveId).UseIdentityColumn();

        builder.Property(leave => leave.Reason).HasMaxLength(200).IsRequired(false);

        builder.HasOne(leave => leave.Doctor)
            .WithMany(doctor => doctor.Leaves)
            .HasForeignKey(leave => leave.DoctorId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
