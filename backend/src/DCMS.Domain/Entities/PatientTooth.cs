using DCMS.Domain.Common;
using DCMS.Domain.Enums;

namespace DCMS.Domain.Entities
{
    public class PatientTooth
    {
        private PatientTooth()
        {
        }

        public PatientTooth(int patientId, byte toothNumber, ToothStatus toothStatus)
        {
            if (!FdiToothNumber.IsValid(toothNumber))
            {
                throw new ArgumentOutOfRangeException(
                    nameof(toothNumber), toothNumber, "The tooth number must be a valid FDI number.");
            }

            PatientId = patientId;
            ToothNumber = toothNumber;
            ToothStatus = toothStatus;
        }

        public int PatientId { get; private set; }

        public byte ToothNumber { get; private set; }

        public ToothStatus ToothStatus { get; set; }

        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

        // Navigation Property

        public Patient Patient { get; set; } = null!;
    }
}
