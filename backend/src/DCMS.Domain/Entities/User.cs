using DCMS.Domain.Enums;

namespace DCMS.Domain.Entities
{
    public class User
    {
        private readonly List<Payment> _voidedPayments = new();
        private readonly IReadOnlyCollection<Payment> _voidedPaymentsView;

        public User()
        {
            _voidedPaymentsView = _voidedPayments.AsReadOnly();
        }

        public int UserId { get; set; }

        public string FullNameAr { get; set; } = string.Empty;

        public string FullNameEn { get; set; } = string.Empty;

        public string Email { get; set; } = string.Empty;

        public string PasswordHash { get; set; } = string.Empty;

        public UserRole Role { get; set; }

        public bool IsActive { get; set; } = true;

        public byte FailedLoginCount { get; set; }

        public DateTime? LockoutEndAt { get; set; }

        // Navigation Properties
        public Doctor? Doctor { get; set; }
        public ICollection<Appointment> CreatedAppointments
        { get; set; } = new List<Appointment>();
        public ICollection<RefreshToken> RefreshTokens
        { get; set; } = new List<RefreshToken>();
        public ICollection<MedicalAttachment> UploadedAttachments
        { get; set; } = new List<MedicalAttachment>();
        public ICollection<Payment> ReceivedPayments
        { get; set; } = new List<Payment>();

        public IReadOnlyCollection<Payment> VoidedPayments => _voidedPaymentsView;

        public ICollection<AuditLog> AuditLogs
        { get; set; } = new List<AuditLog>();
    }
}
