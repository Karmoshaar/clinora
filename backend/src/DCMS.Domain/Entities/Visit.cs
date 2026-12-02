namespace DCMS.Domain.Entities
{
    public class Visit
    {
        private readonly List<VisitTreatment> _visitTreatments = new();
        private readonly IReadOnlyCollection<VisitTreatment> _visitTreatmentsView;

        private Visit()
        {
            _visitTreatmentsView = _visitTreatments.AsReadOnly();
        }

        public Visit(int appointmentId) : this()
        {
            AppointmentId = appointmentId;
        }

        public int VisitId { get; set; }

        public int AppointmentId { get; private set; }

        public string Diagnosis { get; set; } = string.Empty;

        public string? DoctorNotes { get; set; }

        public DateTime VisitDate { get; set; } = DateTime.UtcNow;

        // Navigation Properties
        public Invoice? Invoice { get; set; }
        public Appointment Appointment { get; private set; } = null!;

        public IReadOnlyCollection<VisitTreatment> VisitTreatments => _visitTreatmentsView;

        public ICollection<MedicalAttachment> MedicalAttachments
        { get; set; } = new List<MedicalAttachment>();
    }
}
