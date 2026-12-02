using DCMS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DCMS.Infrastructure.Persistence.Configurations;

public sealed class PatientConditionConfiguration : IEntityTypeConfiguration<PatientCondition>
{
    public void Configure(EntityTypeBuilder<PatientCondition> builder)
    {
        builder.ToTable("PatientConditions");

        builder.HasKey(patientCondition => new { patientCondition.PatientId, patientCondition.ConditionId });

        builder.Property(patientCondition => patientCondition.Notes)
            .HasMaxLength(250)
            .IsRequired(false);

        builder.HasOne(patientCondition => patientCondition.Patient)
            .WithMany(patient => patient.PatientConditions)
            .HasForeignKey(patientCondition => patientCondition.PatientId)
            .OnDelete(DeleteBehavior.NoAction);

        builder.HasOne(patientCondition => patientCondition.MedicalCondition)
            .WithMany(condition => condition.PatientConditions)
            .HasForeignKey(patientCondition => patientCondition.ConditionId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}
