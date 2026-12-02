using DCMS.Domain.Enums;

namespace DCMS.Domain.Entities
{
    public class Payment
    {
        private Payment()
        {
        }

        public Payment(int invoiceId, decimal amount, PaymentMethod paymentMethod, int receivedByUserId)
        {
            ArgumentOutOfRangeException.ThrowIfNegativeOrZero(amount);

            InvoiceId = invoiceId;
            Amount = amount;
            PaymentMethod = paymentMethod;
            ReceivedByUserId = receivedByUserId;
        }

        public int PaymentId { get; set; }

        public int InvoiceId { get; private set; }

        public decimal Amount { get; private set; }

        public PaymentMethod PaymentMethod { get; set; }

        public int ReceivedByUserId { get; set; }

        public DateTime PaymentDate { get; set; } = DateTime.UtcNow;

        public bool IsVoided { get; private set; }

        public int? VoidedByUserId { get; private set; }

        public DateTime? VoidedAt { get; private set; }

        public string? VoidReason { get; private set; }

        // Navigation Properties

        public Invoice Invoice { get; private set; } = null!;

        public User ReceivedByUser { get; set; } = null!;

        public User? VoidedByUser { get; private set; }

        public void Void(int voidedByUserId, string reason, DateTime voidedAtUtc)
        {
            ArgumentOutOfRangeException.ThrowIfNegativeOrZero(voidedByUserId);
            ArgumentException.ThrowIfNullOrWhiteSpace(reason);

            if (reason.Length > 250)
            {
                throw new ArgumentException("The reason must be at most 250 characters.", nameof(reason));
            }

            if (voidedAtUtc.Kind != DateTimeKind.Utc)
            {
                throw new ArgumentException("The void time must be in UTC.", nameof(voidedAtUtc));
            }

            if (IsVoided)
            {
                return;
            }

            VoidedByUserId = voidedByUserId;
            VoidedAt = voidedAtUtc;
            VoidReason = reason;
            IsVoided = true;
        }
    }
}
