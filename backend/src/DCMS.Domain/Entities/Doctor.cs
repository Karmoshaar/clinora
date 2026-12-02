using System;
using System.Collections.Generic;
using System.Text;

namespace DCMS.Domain.Entities
{
    public class Doctor
    {
        public int DoctorId { get; set; }

        public int UserId { get; set; }

        public int SpecialtyId { get; set; }

        public string LicenseNumber { get; set; } = string.Empty;

        public string Phone { get; set; } = string.Empty;

        public decimal ConsultationFee { get; set; }

        // Navigation Properties
        public User User { get; set; } = null!;

        public Specialty Specialty { get; set; } = null!;

        public ICollection<DoctorSchedule> Schedules
        { get; set; } = new List<DoctorSchedule>();

        public ICollection<DoctorLeave> Leaves
        { get; set; } = new List<DoctorLeave>();
        public ICollection<Appointment> Appointments
        { get; set; } = new List<Appointment>();

    }
}
