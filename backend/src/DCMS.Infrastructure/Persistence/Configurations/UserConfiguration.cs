using DCMS.Domain.Entities;
using DCMS.Infrastructure.Persistence.Converters;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DCMS.Infrastructure.Persistence.Configurations;

public sealed class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.ToTable("Users", table =>
        {
            table.HasCheckConstraint("CK_Users_Role", "[Role] IN (N'Admin', N'Receptionist', N'Doctor')");
        });

        builder.HasKey(user => user.UserId);
        builder.Property(user => user.UserId).UseIdentityColumn();

        builder.Property(user => user.FullNameAr).HasMaxLength(150);
        builder.Property(user => user.FullNameEn).HasMaxLength(150);
        builder.Property(user => user.Email).HasMaxLength(256);
        builder.Property(user => user.PasswordHash).HasMaxLength(256);

        builder.Property(user => user.Role)
            .HasConversion<string>()
            .HasMaxLength(20);

        builder.Property(user => user.IsActive).HasDefaultValue(true);
        builder.Property(user => user.FailedLoginCount).HasDefaultValue((byte)0);

        builder.Property(user => user.LockoutEndAt)
            .HasConversion(UtcDateTimeConverter.Instance)
            .IsRequired(false);

        builder.HasIndex(user => user.Email)
            .HasDatabaseName("UX_Users_Email")
            .IsUnique();
    }
}
