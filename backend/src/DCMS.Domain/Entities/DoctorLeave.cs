namespace DCMS.Domain.Entities
{
    public class DoctorLeave
    {
        private DoctorLeave()
        {
        }

        public DoctorLeave(int doctorId, DateOnly startDate, DateOnly endDate, string? reason = null)
        {
            DoctorId = doctorId;
            UpdateDates(startDate, endDate);
            Reason = reason;
        }

        public int LeaveId { get; set; }

        public int DoctorId { get; set; }

        public DateOnly StartDate { get; private set; }

        public DateOnly EndDate { get; private set; }

        public string? Reason { get; set; }

        // Navigation Property
        public Doctor Doctor { get; set; } = null!;

        public void UpdateDates(DateOnly startDate, DateOnly endDate)
        {
            ArgumentOutOfRangeException.ThrowIfLessThan(endDate, startDate);

            StartDate = startDate;
            EndDate = endDate;
        }
    }
}
