using DCMS.Domain.Common;

namespace DCMS.Domain.Entities
{
    public class VisitTreatment
    {
        private VisitTreatment()
        {
        }

        public VisitTreatment(
            int serviceId,
            short quantity,
            decimal unitPrice,
            byte? toothNumber = null,
            string? surface = null,
            string? notes = null)
        {
            ArgumentOutOfRangeException.ThrowIfNegativeOrZero(quantity);
            ArgumentOutOfRangeException.ThrowIfNegative(unitPrice);

            if (toothNumber is byte number && !FdiToothNumber.IsValid(number))
            {
                throw new ArgumentOutOfRangeException(
                    nameof(toothNumber), number, "The tooth number must be a valid FDI number.");
            }

            if (surface is not null && (toothNumber is null || surface.Length is < 1 or > 5
                || surface.Any(code => code is not ('M' or 'O' or 'D' or 'B' or 'L'))))
            {
                throw new ArgumentException(
                    "A surface requires a tooth number and one to five FDI surface codes (M, O, D, B, L).", nameof(surface));
            }

            ServiceId = serviceId;
            Quantity = quantity;
            UnitPrice = unitPrice;
            ToothNumber = toothNumber;
            Surface = surface;
            Notes = notes;
        }

        public int VisitTreatmentId { get; private set; }

        public int VisitId { get; private set; }

        public int ServiceId { get; private set; }

        public byte? ToothNumber { get; private set; }

        public string? Surface { get; private set; }

        public short Quantity { get; private set; }

        public decimal UnitPrice { get; private set; }

        public string? Notes { get; private set; }

        // Navigation Properties

        public Visit Visit { get; private set; } = null!;

        public Service Service { get; private set; } = null!;
    }
}
