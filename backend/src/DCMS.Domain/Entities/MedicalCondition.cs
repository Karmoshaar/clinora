using DCMS.Domain.Enums;
using System;
using System.Collections.Generic;
using System.Text;

namespace DCMS.Domain.Entities
{
    public class MedicalCondition
    {
        public int ConditionId { get; set; }

        public ConditionType ConditionType { get; set; }

        public string NameAr { get; set; } = string.Empty;

        public string NameEn { get; set; } = string.Empty;

        // Navigation Properties
        public ICollection<PatientCondition> PatientConditions
        { get; set; } = new List<PatientCondition>();
    }
}
