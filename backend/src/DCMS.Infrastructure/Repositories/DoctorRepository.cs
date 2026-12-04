using System;
using System.Collections.Generic;
using System.Text;

using DCMS.Application.Interfaces.Repositories;
using DCMS.Domain.Entities;
using DCMS.Domain.Enums;
using DCMS.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace DCMS.Infrastructure.Repositories;

internal sealed class DoctorRepository
    : Repository<Doctor>, IDoctorRepository
{
    public DoctorRepository(
        ApplicationDbContext context)
        : base(context)
    {
    }

    public Task<int?> FindIdByUserAsync(int userId, CancellationToken cancellationToken)
    {
        return _dbSet.AsNoTracking()
            .Where(doctor => doctor.UserId == userId &&
                doctor.User.IsActive && doctor.User.Role == UserRole.Doctor)
            .Select(doctor => (int?)doctor.DoctorId)
            .SingleOrDefaultAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<Doctor>> GetBySpecialtyAsync(
        int specialtyId,
        CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .Where(d => d.SpecialtyId == specialtyId)
            .ToListAsync(cancellationToken);
    }
}
