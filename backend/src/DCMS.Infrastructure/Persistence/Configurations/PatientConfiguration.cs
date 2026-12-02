using DCMS.Domain.Entities;
using DCMS.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DCMS.Infrastructure.Persistence.Configurations;

public sealed class PatientConfiguration : IEntityTypeConfiguration<Patient>
{
    public void Configure(EntityTypeBuilder<Patient> builder)
    {
        builder.ToTable("Patients", table =>
        {
            table.HasCheckConstraint("CK_Patients_Gender", "[Gender] IN ('M', 'F')");
            table.UseSqlOutputClause(false);
        });

        builder.HasKey(patient => patient.PatientId);
        builder.Property(patient => patient.PatientId).UseIdentityColumn();

        builder.Property(patient => patient.FullName).HasMaxLength(150);
        builder.Property(patient => patient.NationalId).HasMaxLength(30).IsRequired(false);
        builder.Property(patient => patient.Phone).HasMaxLength(20);
        builder.Property(patient => patient.Address).HasMaxLength(250).IsRequired(false);
        builder.Property(patient => patient.DoctorAlert).HasMaxLength(500).IsRequired(false);

        builder.Property(patient => patient.Gender)
            .HasConversion(gender => ToGenderCode(gender), code => FromGenderCode(code))
            .HasMaxLength(1)
            .IsUnicode(false)
            .IsFixedLength();

        builder.HasIndex(patient => patient.NationalId)
            .HasDatabaseName("UX_Patients_NationalId")
            .IsUnique()
            .HasFilter("[NationalId] IS NOT NULL");

        builder.HasIndex(patient => patient.Phone)
            .HasDatabaseName("IX_Patients_Phone");
    }

    private static string ToGenderCode(Gender gender) => gender switch
    {
        Gender.Male => "M",
        Gender.Female => "F",
        _ => throw new ArgumentOutOfRangeException(nameof(gender), gender, "Expected Male or Female.")
    };

    private static Gender FromGenderCode(string code) => code.ToUpperInvariant() switch
    {
        "M" => Gender.Male,
        "F" => Gender.Female,
        _ => throw new InvalidOperationException($"Unsupported stored gender code '{code}'.")
    };
}
