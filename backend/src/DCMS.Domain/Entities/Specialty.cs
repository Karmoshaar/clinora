using System;
using System.Collections.Generic;
using System.Numerics;
using System.Text;

namespace DCMS.Domain.Entities
{
 public class Specialty
    {
        public int SpecialtyId { get; set; }

        public string NameAr { get; set; } = string.Empty;

        public string NameEn { get; set; } = string.Empty;

        // Navigation Property
        public ICollection<Doctor> Doctors
        { get; set; } = new List<Doctor>();
    }
}
