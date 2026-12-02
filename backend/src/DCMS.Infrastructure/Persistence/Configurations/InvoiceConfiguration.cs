using DCMS.Domain.Entities;
using DCMS.Infrastructure.Persistence.Converters;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DCMS.Infrastructure.Persistence.Configurations;

public sealed class InvoiceConfiguration : IEntityTypeConfiguration<Invoice>
{
    public void Configure(EntityTypeBuilder<Invoice> builder)
    {
        builder.ToTable("Invoices", table =>
        {
            table.UseSqlOutputClause(false);
            table.HasCheckConstraint("CK_Invoices_ConsultationFee", "[ConsultationFee] >= 0");
            table.HasCheckConstraint("CK_Invoices_TotalAmount", "[TotalAmount] >= 0");
            table.HasCheckConstraint("CK_Invoices_Discount", "[Discount] BETWEEN 0 AND [TotalAmount]");
            table.HasCheckConstraint("CK_Invoices_PaidAmount", "[PaidAmount] BETWEEN 0 AND ([TotalAmount] - [Discount])");
            table.HasCheckConstraint("CK_Invoices_Status", "[Status] IN (N'Unpaid', N'PartiallyPaid', N'Paid')");
        });

        builder.HasKey(invoice => invoice.InvoiceId);
        builder.Property(invoice => invoice.InvoiceId).UseIdentityColumn();

        builder.Property(invoice => invoice.ConsultationFee).HasPrecision(10, 2);
        builder.Property(invoice => invoice.TotalAmount).HasPrecision(10, 2);
        builder.Property(invoice => invoice.Discount).HasPrecision(10, 2).HasDefaultValue(0m);
        builder.Property(invoice => invoice.NetAmount)
            .HasPrecision(11, 2)
            .HasComputedColumnSql("[TotalAmount] - [Discount]", stored: true);
        builder.Ignore(invoice => invoice.RemainingAmount);

        builder.Property(invoice => invoice.PaidAmount)
            .HasPrecision(10, 2)
            .HasDefaultValue(0m)
            .ValueGeneratedOnAddOrUpdate()
            .Metadata.SetBeforeSaveBehavior(PropertySaveBehavior.Ignore);

        builder.Property(invoice => invoice.Status)
            .HasConversion<string>()
            .HasMaxLength(20)
            .ValueGeneratedOnUpdate();

        builder.Property(invoice => invoice.CreatedAt).HasConversion(UtcDateTimeConverter.Instance);

        builder.HasOne(invoice => invoice.Visit)
            .WithOne(visit => visit.Invoice)
            .HasForeignKey<Invoice>(invoice => invoice.VisitId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
