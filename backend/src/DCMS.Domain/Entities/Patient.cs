using DCMS.Domain.Enums;
using System;
using System.Collections.Generic;
using System.Text;

namespace DCMS.Domain.Entities
{
   public class Patient
    {
        public int PatientId { get; set; }

        public string FullName { get; set; } = string.Empty;

        public string? NationalId { get; set; }

        public string Phone { get; set; } = string.Empty;

        public DateOnly DateOfBirth { get; set; }

        public Gender Gender { get; set; }

        public string? Address { get; set; }

        public string? DoctorAlert { get; set; }

        // Navigation Properties
        public ICollection<PatientCondition> PatientConditions
        { get; set; } = new List<PatientCondition>();
        public ICollection<Appointment> Appointments
        { get; set; } = new List<Appointment>();
        public ICollection<PatientTooth> PatientTeeth
        { get; set; } = new List<PatientTooth>();

        public ICollection<MedicalAttachment> MedicalAttachments
        { get; set; } = new List<MedicalAttachment>();

    }
}
