using DCMS.Domain.Enums;
using System;
using System.Collections.Generic;
using System.Text;

namespace DCMS.Domain.Entities
{
    public class AuditLog
    {
        public long LogId { get; set; }

        public string TableName { get; set; } = string.Empty;

        public AuditActionType ActionType { get; set; }

        public string RecordId { get; set; } = string.Empty;

        public string? OldValues { get; set; }

        public string? NewValues { get; set; }

        public int? PerformedByUserId { get; set; }

        public DateTime ChangedAt { get; set; } = DateTime.UtcNow;

        // Navigation Property

        public User? PerformedByUser { get; set; }
    }
}
