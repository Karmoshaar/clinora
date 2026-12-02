using DCMS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DCMS.Infrastructure.Persistence.Configurations;

public sealed class DoctorConfiguration : IEntityTypeConfiguration<Doctor>
{
    public void Configure(EntityTypeBuilder<Doctor> builder)
    {
        builder.ToTable("Doctors", table =>
        {
            table.HasCheckConstraint("CK_Doctors_ConsultationFee", "[ConsultationFee] >= 0");
        });

        builder.HasKey(doctor => doctor.DoctorId);
        builder.Property(doctor => doctor.DoctorId).UseIdentityColumn();

        builder.Property(doctor => doctor.LicenseNumber).HasMaxLength(50);
        builder.Property(doctor => doctor.Phone).HasMaxLength(20);
        builder.Property(doctor => doctor.ConsultationFee).HasPrecision(10, 2);

        builder.HasIndex(doctor => doctor.UserId)
            .HasDatabaseName("UX_Doctors_UserId")
            .IsUnique();

        builder.HasIndex(doctor => doctor.LicenseNumber)
            .HasDatabaseName("UX_Doctors_LicenseNumber")
            .IsUnique();

        builder.HasOne(doctor => doctor.User)
            .WithOne(user => user.Doctor)
            .HasForeignKey<Doctor>(doctor => doctor.UserId)
            .OnDelete(DeleteBehavior.NoAction);

        builder.HasOne(doctor => doctor.Specialty)
            .WithMany(specialty => specialty.Doctors)
            .HasForeignKey(doctor => doctor.SpecialtyId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
