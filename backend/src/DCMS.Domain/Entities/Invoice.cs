using DCMS.Domain.Enums;

namespace DCMS.Domain.Entities;

public class Invoice
{
    private readonly List<Payment> _payments = new();
    private readonly IReadOnlyCollection<Payment> _paymentsView;

    private Invoice()
    {
        _paymentsView = _payments.AsReadOnly();
    }

    public int InvoiceId { get; set; }

    public int VisitId { get; set; }

    public decimal ConsultationFee { get; private set; }

    public decimal TotalAmount { get; private set; }

    public decimal Discount { get; private set; }

    public decimal NetAmount { get; private set; }

    public decimal PaidAmount { get; private set; }

    public InvoiceStatus Status { get; private set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Calculated Property

    public decimal RemainingAmount => NetAmount - PaidAmount;

    // Navigation Properties

    public Visit Visit { get; set; } = null!;

    public IReadOnlyCollection<Payment> Payments => _paymentsView;

    // Uses the totals loaded from the database.
    public bool CanApplyDiscount(decimal proposedDiscount) =>
        proposedDiscount >= 0
        && proposedDiscount <= TotalAmount
        && TotalAmount - proposedDiscount >= PaidAmount;
}
