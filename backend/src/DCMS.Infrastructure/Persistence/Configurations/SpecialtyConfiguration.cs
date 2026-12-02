using DCMS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DCMS.Infrastructure.Persistence.Configurations;

public sealed class SpecialtyConfiguration : IEntityTypeConfiguration<Specialty>
{
    public void Configure(EntityTypeBuilder<Specialty> builder)
    {
        builder.ToTable("Specialties");

        builder.HasKey(specialty => specialty.SpecialtyId);
        builder.Property(specialty => specialty.SpecialtyId).UseIdentityColumn();

        builder.Property(specialty => specialty.NameAr).HasMaxLength(100);
        builder.Property(specialty => specialty.NameEn).HasMaxLength(100);

        builder.HasIndex(specialty => specialty.NameAr)
            .HasDatabaseName("UX_Specialties_NameAr")
            .IsUnique();

        builder.HasIndex(specialty => specialty.NameEn)
            .HasDatabaseName("UX_Specialties_NameEn")
            .IsUnique();
    }
}
