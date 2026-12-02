using DCMS.Domain.Entities;
using DCMS.Infrastructure.Persistence.Converters;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DCMS.Infrastructure.Persistence.Configurations;

public sealed class PaymentConfiguration : IEntityTypeConfiguration<Payment>
{
    public void Configure(EntityTypeBuilder<Payment> builder)
    {
        builder.ToTable("Payments", table =>
        {
            table.UseSqlOutputClause(false);
            table.HasCheckConstraint("CK_Payments_Amount", "[Amount] > 0");
            table.HasCheckConstraint("CK_Payments_PaymentMethod", "[PaymentMethod] IN (N'Cash', N'Card', N'BankTransfer')");
        });

        builder.HasKey(payment => payment.PaymentId);
        builder.Property(payment => payment.PaymentId).UseIdentityColumn();

        builder.Property(payment => payment.Amount).HasPrecision(10, 2);
        builder.Property(payment => payment.PaymentMethod).HasConversion<string>().HasMaxLength(20);
        builder.Property(payment => payment.PaymentDate).HasConversion(UtcDateTimeConverter.Instance);
        builder.Property(payment => payment.IsVoided).HasDefaultValue(false);
        builder.Property(payment => payment.VoidedAt).HasConversion(UtcDateTimeConverter.Instance);
        builder.Property(payment => payment.VoidReason).HasMaxLength(250);

        builder.HasOne(payment => payment.Invoice)
            .WithMany(invoice => invoice.Payments)
            .HasForeignKey(payment => payment.InvoiceId)
            .OnDelete(DeleteBehavior.NoAction);

        builder.HasOne(payment => payment.ReceivedByUser)
            .WithMany(user => user.ReceivedPayments)
            .HasForeignKey(payment => payment.ReceivedByUserId)
            .OnDelete(DeleteBehavior.NoAction);

        builder.HasOne(payment => payment.VoidedByUser)
            .WithMany(user => user.VoidedPayments)
            .HasForeignKey(payment => payment.VoidedByUserId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
