using DCMS.Domain.Entities;
using DCMS.Infrastructure.Persistence.Converters;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DCMS.Infrastructure.Persistence.Configurations;

public sealed class RefreshTokenConfiguration : IEntityTypeConfiguration<RefreshToken>
{
    public void Configure(EntityTypeBuilder<RefreshToken> builder)
    {
        builder.ToTable("RefreshTokens");

        builder.HasKey(token => token.TokenId);
        builder.Property(token => token.TokenId).UseIdentityColumn();

        builder.Property(token => token.TokenHash).HasMaxLength(256);

        builder.Property(token => token.ExpiresAt).HasConversion(UtcDateTimeConverter.Instance);

        builder.Property(token => token.RevokedAt)
     .HasConversion(UtcDateTimeConverter.Instance)
     .IsRequired(false)
     .IsConcurrencyToken();

        builder.HasIndex(token => token.TokenHash)
            .HasDatabaseName("UX_RefreshTokens_TokenHash")
            .IsUnique();

        builder.HasOne(token => token.User)
            .WithMany(user => user.RefreshTokens)
            .HasForeignKey(token => token.UserId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
