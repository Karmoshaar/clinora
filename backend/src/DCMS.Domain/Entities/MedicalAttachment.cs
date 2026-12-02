using System;
using System.Collections.Generic;
using System.Text;

namespace DCMS.Domain.Entities
{
   public class MedicalAttachment
    {
        public int AttachmentId { get; set; }

        public int PatientId { get; set; }

        public int? VisitId { get; set; }

        public string Title { get; set; } = string.Empty;

        public string StoredFileName { get; set; } = string.Empty;

        public string ContentType { get; set; } = string.Empty;

        public long SizeBytes { get; set; }

        public int UploadedByUserId { get; set; }

        public DateTime UploadedAt { get; set; } = DateTime.UtcNow;

        public bool IsDeleted { get; set; } = false;

        // Navigation Properties

        public Patient Patient { get; set; } = null!;

        public Visit? Visit { get; set; }

        public User UploadedByUser { get; set; } = null!;
    }
}
