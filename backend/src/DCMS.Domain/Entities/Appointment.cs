using DCMS.Domain.Enums;

namespace DCMS.Domain.Entities
{
    public class Appointment
    {
        private Appointment()
        {
        }

        public Appointment(
            int patientId,
            int doctorId,
            DateOnly appointmentDate,
            TimeOnly startTime,
            TimeOnly endTime,
            int createdByUserId,
            string? notes = null)
        {
            ChangeTime(startTime, endTime);

            PatientId = patientId;
            DoctorId = doctorId;
            AppointmentDate = appointmentDate;
            CreatedByUserId = createdByUserId;
            Notes = notes;
        }

        public int AppointmentId { get; set; }

        public int PatientId { get; set; }

        public int DoctorId { get; set; }

        public DateOnly AppointmentDate { get; set; }

        public TimeOnly StartTime { get; private set; }

        public TimeOnly EndTime { get; private set; }

        public AppointmentStatus Status { get; private set; }
            = AppointmentStatus.Scheduled;

        public bool IsWalkIn { get; private set; }

        public string? Notes { get; set; }

        public int CreatedByUserId { get; set; }

        // Navigation Properties
        public Visit? Visit { get; private set; }
        public Patient Patient { get; set; } = null!;

        public Doctor Doctor { get; set; } = null!;

        public User CreatedByUser { get; set; } = null!;

        public static Appointment CreateWalkIn(
            int patientId,
            int doctorId,
            DateOnly appointmentDate,
            TimeOnly startTime,
            TimeOnly endTime,
            int createdByUserId,
            string? notes = null)
        {
            return new Appointment(patientId, doctorId, appointmentDate, startTime, endTime, createdByUserId, notes)
            {
                IsWalkIn = true,
                Status = AppointmentStatus.CheckedIn
            };
        }

        public void ChangeTime(TimeOnly startTime, TimeOnly endTime)
        {
            ArgumentOutOfRangeException.ThrowIfLessThanOrEqual(endTime, startTime);

            StartTime = startTime;
            EndTime = endTime;
        }

        public void CheckIn() => TransitionTo(AppointmentStatus.CheckedIn, AppointmentStatus.Scheduled);

        public void StartVisit()
        {
            if (Status == AppointmentStatus.InProgress)
            {
                return;
            }

            TransitionTo(AppointmentStatus.InProgress, AppointmentStatus.CheckedIn);
        }

        public void Cancel() => TransitionTo(
            AppointmentStatus.Cancelled, AppointmentStatus.Scheduled, AppointmentStatus.CheckedIn);

        public void MarkNoShow() => TransitionTo(AppointmentStatus.NoShow, AppointmentStatus.Scheduled);

        private void TransitionTo(
            AppointmentStatus nextStatus,
            AppointmentStatus requiredStatus,
            AppointmentStatus? alternateStatus = null)
        {
            if (Status != requiredStatus && Status != alternateStatus)
            {
                throw new InvalidOperationException($"An appointment cannot transition from {Status} to {nextStatus}.");
            }

            Status = nextStatus;
        }
    }
}
