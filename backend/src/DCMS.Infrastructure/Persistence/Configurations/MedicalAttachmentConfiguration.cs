using DCMS.Domain.Entities;
using DCMS.Infrastructure.Persistence.Converters;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DCMS.Infrastructure.Persistence.Configurations;

public sealed class MedicalAttachmentConfiguration : IEntityTypeConfiguration<MedicalAttachment>
{
    public void Configure(EntityTypeBuilder<MedicalAttachment> builder)
    {
        builder.ToTable("MedicalAttachments", table =>
        {
            table.HasCheckConstraint("CK_MedicalAttachments_SizeBytes", "[SizeBytes] BETWEEN 1 AND 10485760");
        });

        builder.HasKey(attachment => attachment.AttachmentId);
        builder.Property(attachment => attachment.AttachmentId).UseIdentityColumn();

        builder.Property(attachment => attachment.Title).HasMaxLength(150);
        builder.Property(attachment => attachment.StoredFileName).HasMaxLength(100);
        builder.Property(attachment => attachment.ContentType).HasMaxLength(100);
        builder.Property(attachment => attachment.IsDeleted).HasDefaultValue(false);
        builder.Property(attachment => attachment.UploadedAt).HasConversion(UtcDateTimeConverter.Instance);

        builder.HasIndex(attachment => attachment.StoredFileName)
            .HasDatabaseName("UX_MedicalAttachments_StoredFileName")
            .IsUnique();

        builder.HasOne(attachment => attachment.Patient)
            .WithMany(patient => patient.MedicalAttachments)
            .HasForeignKey(attachment => attachment.PatientId)
            .OnDelete(DeleteBehavior.NoAction);

        builder.HasOne(attachment => attachment.Visit)
            .WithMany(visit => visit.MedicalAttachments)
            .HasForeignKey(attachment => attachment.VisitId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.NoAction);

        builder.HasOne(attachment => attachment.UploadedByUser)
            .WithMany(user => user.UploadedAttachments)
            .HasForeignKey(attachment => attachment.UploadedByUserId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
