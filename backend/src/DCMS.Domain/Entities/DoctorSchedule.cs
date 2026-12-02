namespace DCMS.Domain.Entities
{
    public class DoctorSchedule
    {
        private DoctorSchedule()
        {
        }

        public DoctorSchedule(int doctorId, DayOfWeek dayOfWeek, TimeOnly startTime, TimeOnly endTime, byte slotMinutes)
        {
            DoctorId = doctorId;
            UpdateSchedule(dayOfWeek, startTime, endTime, slotMinutes);
        }

        public int ScheduleId { get; set; }

        public int DoctorId { get; set; }

        public DayOfWeek DayOfWeek { get; private set; }

        public TimeOnly StartTime { get; private set; }

        public TimeOnly EndTime { get; private set; }

        public byte SlotMinutes { get; private set; }

        // Navigation Property
        public Doctor Doctor { get; set; } = null!;

        public void UpdateSchedule(DayOfWeek dayOfWeek, TimeOnly startTime, TimeOnly endTime, byte slotMinutes)
        {
            ArgumentOutOfRangeException.ThrowIfLessThanOrEqual(endTime, startTime);

            if (!Enum.IsDefined(dayOfWeek))
            {
                throw new ArgumentOutOfRangeException(nameof(dayOfWeek), dayOfWeek, "The day of the week must be valid.");
            }

            if (slotMinutes is not (15 or 20 or 30))
            {
                throw new ArgumentOutOfRangeException(nameof(slotMinutes), slotMinutes, "A slot must be 15, 20, or 30 minutes.");
            }

            DayOfWeek = dayOfWeek;
            StartTime = startTime;
            EndTime = endTime;
            SlotMinutes = slotMinutes;
        }
    }
}
