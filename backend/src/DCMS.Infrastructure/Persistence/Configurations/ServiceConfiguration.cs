using DCMS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DCMS.Infrastructure.Persistence.Configurations;

public sealed class ServiceConfiguration : IEntityTypeConfiguration<Service>
{
    public void Configure(EntityTypeBuilder<Service> builder)
    {
        builder.ToTable("Services", table =>
        {
            table.HasCheckConstraint("CK_Services_DefaultPrice", "[DefaultPrice] >= 0");
            table.HasCheckConstraint("CK_Services_DurationMinutes", "[DurationMinutes] > 0");
        });

        builder.HasKey(service => service.ServiceId);
        builder.Property(service => service.ServiceId).UseIdentityColumn();

        builder.Property(service => service.Code).HasMaxLength(20);
        builder.Property(service => service.NameAr).HasMaxLength(150);
        builder.Property(service => service.NameEn).HasMaxLength(150);
        builder.Property(service => service.Category).HasMaxLength(50);
        builder.Property(service => service.DefaultPrice).HasPrecision(10, 2);
        builder.Property(service => service.IsActive).HasDefaultValue(true);

        builder.HasIndex(service => service.Code)
            .HasDatabaseName("UX_Services_Code")
            .IsUnique();
    }
}
