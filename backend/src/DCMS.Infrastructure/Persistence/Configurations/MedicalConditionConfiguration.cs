using DCMS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DCMS.Infrastructure.Persistence.Configurations;

public sealed class MedicalConditionConfiguration : IEntityTypeConfiguration<MedicalCondition>
{
    public void Configure(EntityTypeBuilder<MedicalCondition> builder)
    {
        builder.ToTable("MedicalConditions", table =>
        {
            table.HasCheckConstraint(
                "CK_MedicalConditions_ConditionType",
                "[ConditionType] IN (N'Chronic', N'Allergy')");
        });

        builder.HasKey(condition => condition.ConditionId);
        builder.Property(condition => condition.ConditionId).UseIdentityColumn();

        builder.Property(condition => condition.ConditionType)
            .HasConversion<string>()
            .HasMaxLength(20);

        builder.Property(condition => condition.NameAr).HasMaxLength(100);
        builder.Property(condition => condition.NameEn).HasMaxLength(100);

        builder.HasIndex(condition => condition.NameEn)
            .HasDatabaseName("UX_MedicalConditions_NameEn")
            .IsUnique();
    }
}
