namespace DCMS.Domain.Entities
{
    public class Service
    {
        private readonly List<VisitTreatment> _visitTreatments = new();
        private readonly IReadOnlyCollection<VisitTreatment> _visitTreatmentsView;

        public Service()
        {
            _visitTreatmentsView = _visitTreatments.AsReadOnly();
        }

        public int ServiceId { get; set; }

        public string Code { get; set; } = string.Empty;

        public string NameAr { get; set; } = string.Empty;

        public string NameEn { get; set; } = string.Empty;

        public string Category { get; set; } = string.Empty;

        public decimal DefaultPrice { get; set; }

        public short DurationMinutes { get; set; }

        public bool IsActive { get; set; } = true;

        public IReadOnlyCollection<VisitTreatment> VisitTreatments => _visitTreatmentsView;
    }
}
