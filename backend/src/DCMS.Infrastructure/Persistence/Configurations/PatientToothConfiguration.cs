using DCMS.Domain.Entities;
using DCMS.Infrastructure.Persistence.Converters;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DCMS.Infrastructure.Persistence.Configurations;

public sealed class PatientToothConfiguration : IEntityTypeConfiguration<PatientTooth>
{
    public void Configure(EntityTypeBuilder<PatientTooth> builder)
    {
        builder.ToTable("PatientTeeth", table =>
        {
            table.HasCheckConstraint(
                "CK_PatientTeeth_ToothNumber",
                "([ToothNumber] / 10 BETWEEN 1 AND 4 AND [ToothNumber] % 10 BETWEEN 1 AND 8)" +
                " OR ([ToothNumber] / 10 BETWEEN 5 AND 8 AND [ToothNumber] % 10 BETWEEN 1 AND 5)");
            table.HasCheckConstraint(
                "CK_PatientTeeth_ToothStatus",
                "[ToothStatus] IN (N'Healthy', N'Decayed', N'Filled', N'Crown', N'RootCanal', N'Missing', N'Implant')");
        });

        builder.HasKey(tooth => new { tooth.PatientId, tooth.ToothNumber });

        builder.Property(tooth => tooth.ToothStatus).HasConversion<string>().HasMaxLength(20);
        builder.Property(tooth => tooth.UpdatedAt).HasConversion(UtcDateTimeConverter.Instance);

        builder.HasOne(tooth => tooth.Patient)
            .WithMany(patient => patient.PatientTeeth)
            .HasForeignKey(tooth => tooth.PatientId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
