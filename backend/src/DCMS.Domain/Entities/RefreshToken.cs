using System;
using System.Collections.Generic;
using System.Text;

namespace DCMS.Domain.Entities
{
   public class RefreshToken
    {
        public int TokenId { get; set; }

        public int UserId { get; set; }

        public string TokenHash { get; set; } = string.Empty;

        public DateTime ExpiresAt { get; set; }

        public DateTime? RevokedAt { get; set; }

        // Navigation Property
        public User User { get; set; } = null!;
    }
}
