using DCMS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DCMS.Infrastructure.Persistence.Configurations;

public sealed class VisitTreatmentConfiguration : IEntityTypeConfiguration<VisitTreatment>
{
    public void Configure(EntityTypeBuilder<VisitTreatment> builder)
    {
        builder.ToTable("VisitTreatments", table =>
        {
            table.HasCheckConstraint("CK_VisitTreatments_Quantity", "[Quantity] > 0");
            table.HasCheckConstraint("CK_VisitTreatments_UnitPrice", "[UnitPrice] >= 0");
            table.HasCheckConstraint(
                "CK_VisitTreatments_ToothNumber",
                "[ToothNumber] IS NULL" +
                " OR ([ToothNumber] / 10 BETWEEN 1 AND 4 AND [ToothNumber] % 10 BETWEEN 1 AND 8)" +
                " OR ([ToothNumber] / 10 BETWEEN 5 AND 8 AND [ToothNumber] % 10 BETWEEN 1 AND 5)");
            table.HasCheckConstraint(
                "CK_VisitTreatments_Surface",
                "[Surface] IS NULL OR ([ToothNumber] IS NOT NULL AND DATALENGTH([Surface]) BETWEEN 2 AND 10" +
                " AND [Surface] COLLATE Latin1_General_100_BIN2 NOT LIKE N'%[^MODBL]%')");
        });

        builder.HasKey(treatment => treatment.VisitTreatmentId);
        builder.Property(treatment => treatment.VisitTreatmentId).UseIdentityColumn();

        builder.Property(treatment => treatment.ToothNumber).IsRequired(false);
        builder.Property(treatment => treatment.Surface).HasMaxLength(5).IsRequired(false);
        builder.Property(treatment => treatment.UnitPrice).HasPrecision(10, 2);
        builder.Property(treatment => treatment.Notes).HasMaxLength(500).IsRequired(false);

        builder.HasOne(treatment => treatment.Visit)
            .WithMany(visit => visit.VisitTreatments)
            .HasForeignKey(treatment => treatment.VisitId)
            .OnDelete(DeleteBehavior.NoAction);

        builder.HasOne(treatment => treatment.Service)
            .WithMany(service => service.VisitTreatments)
            .HasForeignKey(treatment => treatment.ServiceId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
