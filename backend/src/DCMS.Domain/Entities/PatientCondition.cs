using System;
using System.Collections.Generic;
using System.Text;

namespace DCMS.Domain.Entities
{
  public class PatientCondition
    {
        public int PatientId { get; set; }

        public int ConditionId { get; set; }

        public string? Notes { get; set; }

        // Navigation Properties
        public Patient Patient { get; set; } = null!;

        public MedicalCondition MedicalCondition
        { get; set; } = null!;
    }
}
